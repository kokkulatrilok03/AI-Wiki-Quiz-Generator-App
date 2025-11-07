# LangChain Prompt Templates for Quiz Generation

This document contains the LangChain prompt templates used for quiz and related-topic generation. The current implementation uses Google Generative AI SDK directly, but these templates can be used with LangChain if needed.

## Current Implementation

The current implementation uses direct Google Generative AI SDK calls with the following prompts:

### System Instructions (System Prompt)
```
You are a precise quiz generator. Generate 5–10 MCQs with exactly 4 options each. 
Each item must include question, options, answer, a short explanation (1-2 lines), 
and a difficulty (easy, medium, hard). Also propose 3-8 related_topics. 
Group questions by sections based on the article structure (e.g., 'Introduction', 'History', 'Features', etc.). 
Each question should have a 'section' field indicating which section it belongs to. 
Include a 'sections' array listing all unique section names. 
Extract key entities from the article: people (names of individuals), organizations (institutions, companies, groups), 
and locations (places, cities, countries). Return strictly valid JSON for the schema.
```

### User Prompt Template
```
Title: {article_title}

Article:
{article_text}

Output only JSON strictly matching this schema keys: title, summary, key_entities (with people, organizations, locations arrays), 
related_topics, sections, questions (array with question, options, answer, explanation, difficulty, section).
```

---

## LangChain Prompt Templates

Below are the equivalent LangChain prompt templates that can be used with the `langchain-google-genai` package.

### 1. Quiz Generation Prompt Template

```python
from langchain.prompts import ChatPromptTemplate, SystemMessagePromptTemplate, HumanMessagePromptTemplate
from langchain_core.prompts import PromptTemplate

# System message template
SYSTEM_PROMPT = """You are a precise quiz generator. Generate 5–10 MCQs with exactly 4 options each. 
Each item must include question, options, answer, a short explanation (1-2 lines), 
and a difficulty (easy, medium, hard). Also propose 3-8 related_topics. 
Group questions by sections based on the article structure (e.g., 'Introduction', 'History', 'Features', etc.). 
Each question should have a 'section' field indicating which section it belongs to. 
Include a 'sections' array listing all unique section names. 
Extract key entities from the article: people (names of individuals), organizations (institutions, companies, groups), 
and locations (places, cities, countries). Return strictly valid JSON for the schema."""

# Human message template
HUMAN_PROMPT = """Title: {article_title}

Article:
{article_text}

Output only JSON strictly matching this schema keys: title, summary, key_entities (with people, organizations, locations arrays), 
related_topics, sections, questions (array with question, options, answer, explanation, difficulty, section)."""

# Combined ChatPromptTemplate
QUIZ_GENERATION_PROMPT = ChatPromptTemplate.from_messages([
    ("system", SYSTEM_PROMPT),
    ("human", HUMAN_PROMPT)
])
```

### 2. Alternative: Using PromptTemplate (String Template)

```python
from langchain.prompts import PromptTemplate

QUIZ_PROMPT_TEMPLATE = """You are a precise quiz generator. Generate 5–10 MCQs with exactly 4 options each. 
Each item must include question, options, answer, a short explanation (1-2 lines), 
and a difficulty (easy, medium, hard). Also propose 3-8 related_topics. 
Group questions by sections based on the article structure (e.g., 'Introduction', 'History', 'Features', etc.). 
Each question should have a 'section' field indicating which section it belongs to. 
Include a 'sections' array listing all unique section names. 
Extract key entities from the article: people (names of individuals), organizations (institutions, companies, groups), 
and locations (places, cities, countries). Return strictly valid JSON for the schema.

Title: {article_title}

Article:
{article_text}

Output only JSON strictly matching this schema keys: title, summary, key_entities (with people, organizations, locations arrays), 
related_topics, sections, questions (array with question, options, answer, explanation, difficulty, section)."""

quiz_prompt = PromptTemplate(
    input_variables=["article_title", "article_text"],
    template=QUIZ_PROMPT_TEMPLATE
)
```

### 3. Complete LangChain Implementation Example

```python
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain.prompts import ChatPromptTemplate
from langchain_core.output_parsers import JsonOutputParser
from pydantic import BaseModel, Field
from typing import List, Optional

# Define the output schema
class QuizQuestion(BaseModel):
    question: str
    options: List[str] = Field(min_length=4, max_length=4)
    answer: str
    explanation: str
    difficulty: str
    section: Optional[str] = None

class KeyEntities(BaseModel):
    people: List[str] = Field(default_factory=list)
    organizations: List[str] = Field(default_factory=list)
    locations: List[str] = Field(default_factory=list)

class QuizSchema(BaseModel):
    title: str
    summary: str
    key_entities: Optional[KeyEntities] = Field(default_factory=lambda: KeyEntities())
    related_topics: List[str] = Field(default_factory=list)
    questions: List[QuizQuestion] = Field(min_length=5, max_length=10)
    sections: Optional[List[str]] = Field(default=None)

# Create the prompt template
system_prompt = """You are a precise quiz generator. Generate 5–10 MCQs with exactly 4 options each. 
Each item must include question, options, answer, a short explanation (1-2 lines), 
and a difficulty (easy, medium, hard). Also propose 3-8 related_topics. 
Group questions by sections based on the article structure (e.g., 'Introduction', 'History', 'Features', etc.). 
Each question should have a 'section' field indicating which section it belongs to. 
Include a 'sections' array listing all unique section names. 
Extract key entities from the article: people (names of individuals), organizations (institutions, companies, groups), 
and locations (places, cities, countries). Return strictly valid JSON for the schema."""

human_prompt = """Title: {article_title}

Article:
{article_text}

Output only JSON strictly matching this schema keys: title, summary, key_entities (with people, organizations, locations arrays), 
related_topics, sections, questions (array with question, options, answer, explanation, difficulty, section)."""

prompt = ChatPromptTemplate.from_messages([
    ("system", system_prompt),
    ("human", human_prompt)
])

# Create the LLM chain
llm = ChatGoogleGenerativeAI(
    model="gemini-2.0-flash-exp",
    temperature=0.7,
    google_api_key=os.getenv("GEMINI_API_KEY")
)

# Create output parser
parser = JsonOutputParser(pydantic_object=QuizSchema)

# Create the chain
chain = prompt | llm | parser

# Usage
def generate_quiz_with_langchain(article_title: str, article_text: str) -> QuizSchema:
    result = chain.invoke({
        "article_title": article_title,
        "article_text": article_text[:12000]  # Limit text length
    })
    return QuizSchema(**result)
```

---

## Prompt Design Rationale

### System Prompt Components:

1. **Role Definition**: "You are a precise quiz generator" - Sets clear expectations
2. **Question Requirements**: 
   - 5-10 MCQs (flexible range)
   - Exactly 4 options each (strict requirement)
   - Must include: question, options, answer, explanation, difficulty
3. **Related Topics**: 3-8 suggestions for further reading
4. **Section Grouping**: Questions organized by article sections
5. **Entity Extraction**: People, organizations, locations for key_entities
6. **Output Format**: Strict JSON schema compliance

### User Prompt Components:

1. **Article Title**: Provides context
2. **Article Text**: The actual content to generate quiz from (limited to 12,000 chars)
3. **Schema Instructions**: Explicit JSON structure requirements

### Key Design Decisions:

- **Strict JSON Output**: Ensures parseable responses
- **Section-based Grouping**: Improves quiz organization
- **Entity Extraction**: Adds value beyond just questions
- **Difficulty Levels**: Makes quiz more useful for different skill levels
- **Text Length Limit**: Prevents token limit issues (12,000 chars)

---

## Testing the Prompts

To test these prompts, you can use the following test case:

```python
test_title = "Alan Turing"
test_text = """
Alan Mathison Turing OBE FRS was a British mathematician, computer scientist, 
logician, cryptanalyst, philosopher, and theoretical biologist. Turing was 
highly influential in the development of theoretical computer science, 
providing a formalisation of the concepts of algorithm and computation with 
the Turing machine, which can be considered a model of a general-purpose computer.
"""

# Expected output structure:
{
    "title": "Alan Turing",
    "summary": "...",
    "key_entities": {
        "people": ["Alan Turing", "Alonzo Church"],
        "organizations": ["University of Cambridge", "Bletchley Park"],
        "locations": ["United Kingdom"]
    },
    "sections": ["Early life", "World War II", "Legacy"],
    "questions": [
        {
            "question": "Where did Alan Turing study?",
            "options": ["Harvard", "Cambridge", "Oxford", "Princeton"],
            "answer": "Cambridge",
            "explanation": "Mentioned in the 'Early life' section.",
            "difficulty": "easy",
            "section": "Early life"
        }
    ],
    "related_topics": ["Cryptography", "Enigma machine", "Computer science"]
}
```

---

## Notes

- The current implementation uses Google Generative AI SDK directly for better performance and simpler error handling
- These LangChain templates are provided for compatibility and future extensibility
- The prompts are designed to minimize hallucination by grounding outputs in the provided article text
- JSON output is enforced to ensure structured, parseable responses

