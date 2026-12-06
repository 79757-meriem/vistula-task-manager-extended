# Vistula Task Manager Extended

**Student ID:** 79757

**Deployed application:** https://79757-meriem.github.io/vistula-task-manager-extended/

A task manager with categories and filters, built with HTML, CSS, JavaScript and Supabase.

## Database structure

The full SQL is in [database.sql](database.sql).

### Table: categories

| Column | Type | Notes |
| --- | --- | --- |
| id | BIGINT | Primary key, generated automatically |
| name | TEXT | Required |

### Table: tasks

| Column | Type | Notes |
| --- | --- | --- |
| id | BIGINT | Primary key, generated automatically |
| title | TEXT | Required |
| description | TEXT | Optional |
| completed | BOOLEAN | Default false |
| category_id | BIGINT | Foreign key to categories.id |

## Relationship between tasks and categories

It is a one-to-many relationship. Each task belongs to one category, and each category can have many tasks. The foreign key `tasks.category_id` stores the `id` of the task's category.

## Example REST API requests

Base URL: `https://nlpukauqurpwszrihtsl.supabase.co/rest/v1`

Each request sends the publishable key from `config.json` in the `apikey` header.

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/categories?select=*` | Get all categories |
| POST | `/categories` with body `{"name": "Sport"}` | Create a category |
| GET | `/tasks?select=*,categories(name)` | Get tasks with category names |
| GET | `/tasks?category_id=eq.1` | Get tasks from one category |
| GET | `/tasks?completed=eq.false` | Get incomplete tasks |
| PATCH | `/tasks?id=eq.1` with body `{"category_id": 2}` | Change a task's category |

## Pull Requests

- Rida's Pull Request in my repository: pending
- My Pull Request in Rida's repository: pending
