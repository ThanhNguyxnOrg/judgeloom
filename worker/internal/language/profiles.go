package language

import (
	"strings"

	"github.com/ThanhNguyxnOrg/judgeloom/worker/internal/executor"
)

type Profile struct {
	Key        string
	SourceName string
	Compile    *executor.RunSpec
	Run        executor.RunSpec
}

// SupportedKeys returns the canonical language keys supported by the worker.
func SupportedKeys() []string {
	return []string{"PY3", "C", "CPP17", "CPP20", "JAVA", "GO", "JS", "RUST"}
}

func Get(key string) (Profile, bool) {
	switch strings.ToUpper(strings.TrimSpace(key)) {
	case "PY3", "PYTHON3", "PYTHON":
		return Profile{
			Key:        "PY3",
			SourceName: "main.py",
			Run:        executor.RunSpec{Args: []string{"python3", "main.py"}},
		}, true
	case "C", "C11", "C17", "GCC":
		return Profile{
			Key:        "C",
			SourceName: "main.c",
			Compile: &executor.RunSpec{
				Args:          []string{"gcc", "-O2", "-std=c11", "-o", "main", "main.c", "-lm"},
				CopyOutCached: []string{"main"},
			},
			Run: executor.RunSpec{Args: []string{"/w/main"}},
		}, true
	case "CPP17", "CPP", "C++17":
		return Profile{
			Key:        "CPP17",
			SourceName: "main.cpp",
			Compile: &executor.RunSpec{
				Args:          []string{"g++", "-O2", "-std=c++17", "-o", "main", "main.cpp"},
				CopyOutCached: []string{"main"},
			},
			Run: executor.RunSpec{Args: []string{"/w/main"}},
		}, true
	case "CPP20", "C++20":
		return Profile{
			Key:        "CPP20",
			SourceName: "main.cpp",
			Compile: &executor.RunSpec{
				Args:          []string{"g++", "-O2", "-std=c++20", "-o", "main", "main.cpp"},
				CopyOutCached: []string{"main"},
			},
			Run: executor.RunSpec{Args: []string{"/w/main"}},
		}, true
	case "JAVA", "JAVA21", "OPENJDK":
		return Profile{
			Key:        "JAVA",
			SourceName: "Main.java",
			Compile: &executor.RunSpec{
				Args:          []string{"javac", "-encoding", "UTF-8", "Main.java"},
				CopyOutCached: []string{"Main.class"},
			},
			Run: executor.RunSpec{Args: []string{"java", "-cp", "/w", "Main"}},
		}, true
	case "GO", "GOLANG":
		return Profile{
			Key:        "GO",
			SourceName: "main.go",
			Compile: &executor.RunSpec{
				Args:          []string{"go", "build", "-o", "main", "main.go"},
				CopyOutCached: []string{"main"},
			},
			Run: executor.RunSpec{Args: []string{"/w/main"}},
		}, true
	case "JS", "NODE", "NODEJS", "JAVASCRIPT":
		return Profile{
			Key:        "JS",
			SourceName: "main.js",
			Run:        executor.RunSpec{Args: []string{"node", "main.js"}},
		}, true
	case "RUST", "RS":
		return Profile{
			Key:        "RUST",
			SourceName: "main.rs",
			Compile: &executor.RunSpec{
				Args:          []string{"rustc", "-O", "-o", "main", "main.rs"},
				CopyOutCached: []string{"main"},
			},
			Run: executor.RunSpec{Args: []string{"/w/main"}},
		}, true
	default:
		return Profile{}, false
	}
}
