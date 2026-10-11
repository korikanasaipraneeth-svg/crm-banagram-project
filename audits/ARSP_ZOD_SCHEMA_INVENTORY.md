# ZOD SCHEMA INVENTORY
1. `createLeadSchema` - Strict object, validates Lead creation preventing Mass Assignment.
2. `updateLeadSchema` - Strict object, allows optional fields.
3. `convertLeadSchema` - Validates opportunity constraints.
4. `updateDealStageSchema` - Enforces Enum stage transitions.
5. `createTaskSchema` - Enforces date formats and priority Enums.
6. `updateTaskStatusSchema` - Enforces status Enums.
7. `aiQuerySchema` - Prevents oversized prompt injections (max 1000 chars).
8. `createQuotationSchema` - Validates UUID format and numeric discount limits (0-100).
9. `logActivitySchema` - Enforces duration rules and event type Enums.
