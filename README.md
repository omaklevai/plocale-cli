# plocale-cli

Prompt files drift between languages when a team writes system prompts in one
script and examples in another. This CLI reads a directory of prompt text and
reports which lines carry more than one writing system.

## What it does

- Walks a directory, or a single file, and reads only text extensions by default
- Counts letters per script: latin, han, hiragana, katakana, hangul, cyrillic, arabic, devanagari
- Treats han, hiragana, and katakana as one CJK family so Japanese lines are not flagged
- Flags a line as mixed when two families each hold at least `--min-ratio` of its letters
- Prints only mixed lines in text mode, the full report in `--json` mode

## Usage

```
node --experimental-strip-types src/cli.ts prompts/ --min-ratio 0.2
```

```
min-ratio 0.20

prompts/support.md  (12 lines, 2 mixed)
  scripts: latin=210 han=48
     4  MIXED  han:14 latin:9
     9  MIXED  latin:22 han:6

1 file(s), 2 mixed line(s)
```

Exit code is 1 when any mixed line is found, 0 when clean, 2 on bad input.

## Caveats

- Digits, punctuation, and whitespace are ignored, so pure numbers never count
- A line holding only CJK scripts is treated as monolingual
- Files are read up to `--max-lines`, default 5000, to keep large dumps cheap

## Tests

```
npm test
```
