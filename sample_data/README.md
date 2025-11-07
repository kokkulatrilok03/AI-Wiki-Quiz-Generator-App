# Sample Data

This folder contains example Wikipedia URLs tested and their corresponding JSON API outputs from the AI Wiki Quiz Generator.

## Structure

- `urls.txt` - List of tested Wikipedia URLs
- `example_outputs/` - JSON files containing API responses for each URL
- Each JSON file is named after the article title (sanitized for filename)

## Tested URLs

1. **Alan Turing** - Computer science pioneer
2. **Python (programming language)** - Popular programming language
3. **Machine Learning** - AI subfield
4. **Quantum Computing** - Advanced computing technology

## Usage

These sample outputs demonstrate:
- The structure of quiz JSON responses
- Key entities extraction (people, organizations, locations)
- Section-wise question grouping
- Related topics suggestions
- Question difficulty levels and explanations

## API Endpoint

All outputs were generated using:
```
POST http://localhost:8000/generate_quiz
Body: { "url": "https://en.wikipedia.org/wiki/..." }
```

