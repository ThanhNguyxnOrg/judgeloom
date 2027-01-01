package language

import "testing"

func TestGetSupportedProfilesAndAliases(t *testing.T) {
	cases := []struct {
		input       string
		wantKey     string
		wantSource  string
		wantCompile bool
	}{
		{"py3", "PY3", "main.py", false},
		{"python3", "PY3", "main.py", false},
		{"c", "C", "main.c", true},
		{"c11", "C", "main.c", true},
		{"cpp17", "CPP17", "main.cpp", true},
		{"C++20", "CPP20", "main.cpp", true},
		{"java", "JAVA", "Main.java", true},
		{"java21", "JAVA", "Main.java", true},
		{"go", "GO", "main.go", true},
		{"golang", "GO", "main.go", true},
		{"js", "JS", "main.js", false},
		{"node", "JS", "main.js", false},
		{"rust", "RUST", "main.rs", true},
		{"rs", "RUST", "main.rs", true},
	}

	for _, tc := range cases {
		p, ok := Get(tc.input)
		if !ok {
			t.Fatalf("Get(%q) returned ok=false, want true", tc.input)
		}
		if p.Key != tc.wantKey {
			t.Fatalf("Get(%q).Key = %q, want %q", tc.input, p.Key, tc.wantKey)
		}
		if p.SourceName != tc.wantSource {
			t.Fatalf("Get(%q).SourceName = %q, want %q", tc.input, p.SourceName, tc.wantSource)
		}
		if (p.Compile != nil) != tc.wantCompile {
			t.Fatalf("Get(%q) compile=%v, want %v", tc.input, p.Compile != nil, tc.wantCompile)
		}
		if len(p.Run.Args) == 0 {
			t.Fatalf("Get(%q).Run.Args is empty", tc.input)
		}
	}
}

func TestSupportedKeysResolve(t *testing.T) {
	keys := SupportedKeys()
	if len(keys) != 8 {
		t.Fatalf("SupportedKeys() len=%d, want 8", len(keys))
	}
	for _, key := range keys {
		p, ok := Get(key)
		if !ok || p.Key != key {
			t.Fatalf("SupportedKeys() key %q did not round-trip: ok=%v got=%q", key, ok, p.Key)
		}
	}
}

func TestGetUnknownLanguage(t *testing.T) {
	if _, ok := Get("brainfuck"); ok {
		t.Fatal("expected unknown language to return ok=false")
	}
}
