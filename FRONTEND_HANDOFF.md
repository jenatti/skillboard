# SkillBoard Frontend Development Handoff

## Project Overview
SkillBoard is a multi-tenant SaaS app built on SaaS Foundry that enables organizations to track employee skills, certifications, and training progress. This document provides all the context needed to continue with Phase 3: Frontend Development.

## Current Status
- ✅ **Phase 1 Complete**: Data Model & Database Schema
- ✅ **Phase 2 Complete**: Backend API Development
- 🔄 **Phase 3 Ready**: Frontend Development

## Backend API Endpoints Available

### Skills Management
```
GET    /orgs/:orgId/skills                    - List org skills
POST   /orgs/:orgId/skills                    - Create skill (ADMIN+)
PUT    /orgs/:orgId/skills/:skillId          - Update skill (ADMIN+)
DELETE /orgs/:orgId/skills/:skillId          - Delete skill (ADMIN+)
GET    /users/:userId/skills                  - Get user skills
POST   /users/:userId/skills                  - Add/update user skill
DELETE /users/:userId/skills/:skillId        - Remove user skill
```

### Training Goals
```
GET    /orgs/:orgId/training-goals           - List org goals
POST   /orgs/:orgId/training-goals           - Create goal (ADMIN+)
PUT    /orgs/:orgId/training-goals/:goalId   - Update goal (ADMIN+)
DELETE /orgs/:orgId/training-goals/:goalId   - Delete goal (ADMIN+)
GET    /users/:userId/goals                  - Get user goals
POST   /users/:userId/goals/:goalId          - Update goal status
```

### Certifications
```
GET    /users/:userId/certifications         - Get user certifications
POST   /users/:userId/certifications         - Upload certification
PATCH  /certifications/:certId               - Approve/reject (ADMIN+)
DELETE /certifications/:certId               - Delete certification
GET    /orgs/:orgId/certifications/pending   - Get pending certifications (ADMIN+)
```

## Data Models

### Skill
```typescript
{
  id: string
  name: string
  description?: string
  orgId: string
  createdAt: Date
  updatedAt: Date
}
```

### UserSkill
```typescript
{
  id: string
  userId: string
  skillId: string
  level: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'EXPERT' | 'MASTER'
  createdAt: Date
  updatedAt: Date
  skill: Skill // includes skill details
}
```

### TrainingGoal
```typescript
{
  id: string
  orgId: string
  title: string
  description?: string
  dueDate?: Date
  createdBy: string
  createdAt: Date
  updatedAt: Date
  creator: { id: string, email: string }
  _count: { userGoals: number }
}
```

### UserGoal
```typescript
{
  id: string
  userId: string
  goalId: string
  status: 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETE'
  completedAt?: Date
  createdAt: Date
  updatedAt: Date
  goal: TrainingGoal // includes goal details
}
```

### Certification
```typescript
{
  id: string
  userId: string
  name: string
  fileUrl?: string
  status: 'PENDING' | 'APPROVED' | 'REJECTED'
  approvedBy?: string
  approvedAt?: Date
  createdAt: Date
  updatedAt: Date
  approver?: { id: string, email: string }
}
```

## Authentication & RBAC
- Uses existing SaaS Foundry session-based auth
- All API calls require session cookies
- Roles: OWNER, ADMIN, MEMBER
- Users can only access data from organizations they belong to
- ADMIN+ can manage org-level resources (skills, goals)
- Users can only manage their own personal data

## Existing Frontend Structure
- **Framework**: Next.js 14 with App Router
- **Styling**: TailwindCSS
- **Location**: `apps/web/`
- **Auth Context**: `apps/web/context/AuthContext.tsx`
- **API Proxy**: `apps/web/lib/api.ts`

### Key Existing Pages
- `/login` - Authentication
- `/register` - User registration
- `/dashboard` - Basic dashboard (needs enhancement)
- `/orgs` - Organization listing
- `/orgs/[orgId]/members` - Member management

## Phase 3 Requirements

### 3.1 Layout & Navigation
- Create sidebar navigation component
- Implement responsive design (mobile hamburger menu)
- Add breadcrumb navigation
- Create layout wrapper with auth context

### 3.2 Dashboard Pages
- **Personal Dashboard** (`/dashboard`):
  - Skills overview with level indicators
  - Active training goals with progress
  - Recent certifications
  - Progress charts and stats
- **Org Dashboard** (`/orgs/[orgId]/dashboard`):
  - Org-wide progress overview
  - Goal completion statistics
  - Member activity feed
  - Skills distribution charts

### 3.3 Skills Management
- **Skills Catalog** (`/orgs/[orgId]/skills`):
  - Grid view of all skills
  - Add/edit skills (ADMIN+)
  - Skill search and filtering
- **User Skills** (`/users/[userId]/skills`):
  - Personal skills with level selection
  - Skill assessment interface
  - Progress tracking

### 3.4 Training Goals
- **Goals Management** (`/orgs/[orgId]/training-goals`):
  - List all org goals
  - Create/edit goals (ADMIN+)
  - Assign goals to members
  - Goal progress tracking
- **User Goals** (`/users/[userId]/goals`):
  - Personal goal dashboard
  - Goal status updates
  - Completion tracking

### 3.5 Certifications
- **Certification Management** (`/users/[userId]/certifications`):
  - Upload new certifications
  - View certification status
  - Download certification files
- **Admin Certification Review** (`/orgs/[orgId]/certifications`):
  - Pending certifications list
  - Approve/reject interface
  - Certification history

### 3.6 Member Management
- **Member Profiles** (`/orgs/[orgId]/members/[userId]`):
  - Member overview with skills
  - Goal progress
  - Certification history
  - Activity timeline

## UI Components to Build

### 4.1 Core Components
- `SkillTag` - Skill pill with level stars
- `GoalCard` - Training goal card with status
- `CertificationRow` - Certification with status and actions
- `ProgressChart` - Donut chart for completion %
- `StatusBadge` - Color-coded pill for status
- `LevelIndicator` - Skill level visualization

### 4.2 Form Components
- `SkillForm` - Add/edit skills
- `GoalForm` - Create/edit training goals
- `CertificationUpload` - File upload with validation
- `UserSkillForm` - Update personal skills

### 4.3 Data Display
- `SkillsGrid` - Skills catalog display
- `GoalsTable` - Goals list with filtering
- `CertificationsList` - Certifications with actions
- `MemberList` - Members with skills overview

### 4.4 Charts & Analytics
- `ProgressRing` - Circular progress indicator
- `SkillsChart` - Skills distribution visualization
- `GoalsChart` - Goal completion trends
- `ActivityFeed` - Recent activity timeline

## Design Guidelines

### Color Palette
- **Primary**: Indigo/Blue (trust)
- **Secondary**: Emerald/Green (success)
- **Status Colors**:
  - Gray: TODO/NOT_STARTED
  - Amber: DOING/IN_PROGRESS
  - Green: DONE/COMPLETE
  - Orange: PENDING
  - Red: REJECTED

### UI Patterns
- Neutral gray background, white cards, rounded corners, soft shadows
- Typography: Inter or system sans; bold headers, clean body text
- Modals for create/edit operations
- Drawers for detail views
- Toasts for success/failure feedback
- Optimistic UI updates where safe

### Mobile Responsiveness
- Sidebar → hamburger top nav
- Tables → card lists
- Cards stack vertically

## API Integration Pattern

### Frontend API Routes
Create proxy routes in `apps/web/app/api/`:
- `/api/skills/[...path]`
- `/api/training-goals/[...path]`
- `/api/certifications/[...path]`

### Data Fetching
- Use existing API proxy pattern from `apps/web/lib/api.ts`
- All requests include `credentials: 'include'`
- Handle loading and error states
- Implement optimistic updates where appropriate

## Sample Data Available
The database is seeded with:
- 2 organizations: "Acme" and "Globex"
- Users: olivia.owner@example.com, adam.admin@example.com, mona.member@example.com, gary.guest@example.com
- Skills: JavaScript, React, Node.js, TypeScript, Python, Machine Learning, etc.
- Training goals with due dates
- Sample certifications (pending, approved, rejected)
- User skill assignments and goal progress

## Development Setup
```bash
# Start the development environment
npm run dev

# This will start:
# - Frontend: http://localhost:3000
# - Backend: http://localhost:3001
# - Database: PostgreSQL on localhost:5432
# - MailHog: http://localhost:8025
# - MinIO: http://localhost:9000
```

## Testing Credentials
- **Admin User**: olivia.owner@example.com / test
- **Member User**: mona.member@example.com / test
- **Cross-org User**: gary.guest@example.com / test

## Next Steps for AI Agent
1. Start with Phase 3.1: Layout & Navigation
2. Build the sidebar navigation component
3. Create the enhanced dashboard pages
4. Implement skills management interfaces
5. Add training goals functionality
6. Build certification management
7. Create member profile pages
8. Add UI components as needed
9. Ensure mobile responsiveness
10. Test all user roles and permissions

## Important Notes
- All existing SaaS Foundry functionality must continue to work
- Maintain the existing auth flow and session management
- Follow the existing API proxy pattern
- Use TailwindCSS for styling
- Implement proper error handling and loading states
- Ensure RBAC is enforced in the UI (disable actions users can't take)
- Test with different user roles and organizations

## Files to Focus On
- `apps/web/app/dashboard/page.tsx` - Enhance existing dashboard
- `apps/web/app/orgs/[orgId]/` - Add new org-specific pages
- `apps/web/components/` - Create new UI components
- `apps/web/app/api/` - Add new API proxy routes
- `apps/web/context/AuthContext.tsx` - May need enhancements for user data

Good luck with the frontend development! The backend is solid and ready to support all the required functionality.
