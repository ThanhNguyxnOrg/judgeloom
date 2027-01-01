package checker

import (
	"context"
	"strings"
	"sync"
	"time"

	"github.com/ThanhNguyxnOrg/judgeloom/worker/internal/api"
	"github.com/ThanhNguyxnOrg/judgeloom/worker/internal/executor"
	"github.com/ThanhNguyxnOrg/judgeloom/worker/internal/runner"
	"github.com/ThanhNguyxnOrg/judgeloom/worker/third_party/testlib"
)

type InteractiveChecker struct {
	Judge  *executor.GoJudge
	Runner *runner.Runner

	mu               sync.Mutex
	interactorFileID string
}

func (c *InteractiveChecker) Close(ctx context.Context) {
	if c == nil || c.Judge == nil {
		return
	}
	c.mu.Lock()
	fileID := c.interactorFileID
	c.interactorFileID = ""
	c.mu.Unlock()
	if fileID != "" {
		_ = c.Judge.DeleteFile(ctx, fileID)
	}
}

func (c *InteractiveChecker) compiledInteractor(
	ctx context.Context,
	spec api.Checker,
	memoryLimit int64,
) (string, string, error) {
	c.mu.Lock()
	defer c.mu.Unlock()
	if c.interactorFileID != "" {
		return c.interactorFileID, "", nil
	}

	compiled, err := c.Judge.Run(ctx, executor.RunSpec{
		Args:          []string{"g++", "-O2", "-std=c++17", "-o", "interactor", "interactor.cpp"},
		Env:           []string{"PATH=/usr/local/bin:/usr/bin:/bin", "LANG=C.UTF-8"},
		CopyIn:        map[string][]byte{"interactor.cpp": []byte(spec.Source), "testlib.h": testlib.Header},
		CopyOutCached: []string{"interactor"},
		CPUTime:       10 * time.Second,
		ClockTime:     20 * time.Second,
		MemoryBytes:   compileMemoryLimit(memoryLimit),
		ProcLimit:     64,
	})
	if err != nil {
		return "", "", err
	}
	if compiled.Status != "AC" {
		return "", checkerMessage(compiled), nil
	}
	fileID := compiled.FileIDs["interactor"]
	if fileID == "" {
		return "", "interactor binary was not produced", nil
	}
	c.interactorFileID = fileID
	return fileID, "", nil
}

func (c *InteractiveChecker) Check(
	ctx context.Context,
	spec api.Checker,
	language string,
	source string,
	input []byte,
	timeLimit time.Duration,
	memoryLimit int64,
) (Result, error) {
	if c.Runner == nil {
		return Result{Status: "IE", Message: "interactive checker is not configured"}, nil
	}
	participant, err := c.Runner.Prepare(ctx, language, source, memoryLimit)
	if err != nil {
		return Result{}, err
	}
	defer c.Runner.CleanupPrepared(context.Background(), participant)
	return c.CheckPrepared(ctx, spec, participant, input, timeLimit, memoryLimit)
}

func (c *InteractiveChecker) CheckPrepared(
	ctx context.Context,
	spec api.Checker,
	participant executor.RunSpec,
	input []byte,
	timeLimit time.Duration,
	memoryLimit int64,
) (Result, error) {
	if spec.Source == "" {
		return Result{Status: "IE", Message: "interactive checker source is missing"}, nil
	}
	if c.Judge == nil || c.Runner == nil {
		return Result{Status: "IE", Message: "interactive checker is not configured"}, nil
	}

	interactorFileID, compileMsg, err := c.compiledInteractor(ctx, spec, memoryLimit)
	if err != nil {
		return Result{}, err
	}
	if interactorFileID == "" {
		return Result{Status: "IE", Message: compileMsg}, nil
	}

	participant.CPUTime = timeLimit
	participant.ClockTime = 2 * timeLimit
	participant.MemoryBytes = memoryLimit
	participant.ProcLimit = 64
	interactorLimit := checkerTimeLimit(2 * timeLimit)
	interactor := executor.RunSpec{
		Args:         []string{"/w/interactor", "/w/input.txt"},
		CopyIn:       map[string][]byte{"input.txt": input},
		CopyInCached: map[string]string{"interactor": interactorFileID},
		CPUTime:      interactorLimit,
		ClockTime:    2 * interactorLimit,
		MemoryBytes:  compileMemoryLimit(memoryLimit),
		ProcLimit:    64,
	}

	result, err := c.Judge.RunInteractive(ctx, participant, interactor)
	if err != nil {
		return Result{}, err
	}
	if result.Participant.Status != "AC" {
		message := strings.TrimSpace(string(result.Participant.Stderr))
		if message == "" {
			message = result.Participant.Error
		}
		return Result{
			Status:  result.Participant.Status,
			Message: message,
			Time:    result.Participant.Time,
			Memory:  result.Participant.Memory,
		}, nil
	}
	if result.Interactor.Status == "TLE" || result.Interactor.Status == "MLE" ||
		result.Interactor.Status == "OLE" || result.Interactor.Status == "IE" {
		return Result{
			Status:  result.Interactor.Status,
			Message: checkerMessage(result.Interactor),
			Time:    result.Participant.Time,
			Memory:  result.Participant.Memory,
		}, nil
	}

	switch result.Interactor.ExitStatus {
	case 0:
		return Result{Status: "AC", Time: result.Participant.Time, Memory: result.Participant.Memory}, nil
	case 1:
		return Result{Status: "WA", Message: checkerMessage(result.Interactor), Time: result.Participant.Time, Memory: result.Participant.Memory}, nil
	case 2, 4, 8:
		return Result{Status: "PE", Message: checkerMessage(result.Interactor), Time: result.Participant.Time, Memory: result.Participant.Memory}, nil
	case 7, 5:
		return Result{
			Status:  "PT",
			Points:  parsePoints(string(result.Interactor.Stderr)),
			Message: checkerMessage(result.Interactor),
			Time:    result.Participant.Time,
			Memory:  result.Participant.Memory,
		}, nil
	default:
		return Result{Status: "IE", Message: checkerMessage(result.Interactor), Time: result.Participant.Time, Memory: result.Participant.Memory}, nil
	}
}
