# SkillBoard Development Plan

## Overview
SkillBoard is a multi-tenant SaaS app built on SaaS Foundry that enables organizations to track employee skills, certifications, and training progress. This plan outlines the complete development roadmap.

## Phase 1: Data Model & Database Schema

### 1.1 Prisma Schema Extensions
- [x] Add new models to `prisma/schema.prisma`:
  - `Skill` model (id, name, description?, orgId)
  - `UserSkill` model (id, userId, skillId, level, createdAt, updatedAt)
  - `Certification` model (id, userId, name, fileUrl, status, approvedBy?, approvedAt?, createdAt, updatedAt)
  - `TrainingGoal` model (id, orgId, title, description, dueDate?, createdBy, createdAt, updatedAt)
  - `UserGoal` model (id, userId, goalId, status, completedAt?, createdAt, updatedAt)
- [x] Add enum for certification status: `PENDING`, `APPROVED`, `REJECTED`
- [x] Add enum for goal status: `NOT_STARTED`, `IN_PROGRESS`, `COMPLETE`
- [x] Add enum for skill levels: `BEGINNER`, `INTERMEDIATE`, `ADVANCED`, `EXPERT`, `MASTER`
- [x] Create and run migration
- [x] Update seed data with sample skills, goals, and certifications

### 1.2 Database Relationships
- [x] Ensure proper foreign key relationships
- [x] Add indexes for performance (orgId, userId, status)
- [x] Add unique constraints where needed

## Phase 2: Backend API Development

### 2.1 Skills Module
- [x] Create `apps/api/src/skills/` directory
- [x] Create `SkillsModule`, `SkillsController`, `SkillsService`
- [x] Implement endpoints:
  - [x] `GET /orgs/:orgId/skills` - List org skills
  - [x] `POST /orgs/:orgId/skills` - Create skill (ADMIN+)
  - [x] `PUT /orgs/:orgId/skills/:skillId` - Update skill (ADMIN+)
  - [x] `DELETE /orgs/:orgId/skills/:skillId` - Delete skill (ADMIN+)
  - [x] `GET /users/:userId/skills` - Get user skills
  - [x] `POST /users/:userId/skills` - Add/update user skill
  - [x] `DELETE /users/:userId/skills/:skillId` - Remove user skill

### 2.2 Training Goals Module
- [x] Create `apps/api/src/training-goals/` directory
- [x] Create `TrainingGoalsModule`, `TrainingGoalsController`, `TrainingGoalsService`
- [x] Implement endpoints:
  - [x] `GET /orgs/:orgId/training-goals` - List org goals
  - [x] `POST /orgs/:orgId/training-goals` - Create goal (ADMIN+)
  - [x] `PUT /orgs/:orgId/training-goals/:goalId` - Update goal (ADMIN+)
  - [x] `DELETE /orgs/:orgId/training-goals/:goalId` - Delete goal (ADMIN+)
  - [x] `GET /users/:userId/goals` - Get user goals
  - [x] `PATCH /users/:userId/goals/:goalId` - Update goal status

### 2.3 Certifications Module
- [x] Create `apps/api/src/certifications/` directory
- [x] Create `CertificationsModule`, `CertificationsController`, `CertificationsService`
- [x] Implement endpoints:
  - [x] `GET /users/:userId/certifications` - Get user certifications
  - [x] `POST /users/:userId/certifications` - Upload certification
  - [x] `PATCH /certifications/:certId` - Approve/reject (ADMIN+)
  - [x] `DELETE /certifications/:certId` - Delete certification

### 2.4 File Upload Service
- [ ] Create `apps/api/src/storage/` directory
- [ ] Implement MinIO integration for certification file uploads
- [ ] Add file validation (type, size limits)
- [ ] Implement secure file serving

### 2.5 RBAC Guards & Validation
- [ ] Extend existing guards for new endpoints
- [ ] Add org membership validation
- [ ] Implement role-based access control for all endpoints
- [ ] Add audit logging for sensitive operations

## Phase 3: Frontend Development

### 3.1 Layout & Navigation
- [ ] Create sidebar navigation component
- [ ] Implement responsive design (mobile hamburger menu)
- [ ] Add breadcrumb navigation
- [ ] Create layout wrapper with auth context

### 3.2 Dashboard Pages
- [ ] **Personal Dashboard** (`/dashboard`):
  - [ ] Skills overview with level indicators
  - [ ] Active training goals with progress
  - [ ] Recent certifications
  - [ ] Progress charts and stats
- [ ] **Org Dashboard** (`/orgs/[orgId]/dashboard`):
  - [ ] Org-wide progress overview
  - [ ] Goal completion statistics
  - [ ] Member activity feed
  - [ ] Skills distribution charts

### 3.3 Skills Management
- [ ] **Skills Catalog** (`/orgs/[orgId]/skills`):
  - [ ] Grid view of all skills
  - [ ] Add/edit skills (ADMIN+)
  - [ ] Skill search and filtering
- [ ] **User Skills** (`/users/[userId]/skills`):
  - [ ] Personal skills with level selection
  - [ ] Skill assessment interface
  - [ ] Progress tracking

### 3.4 Training Goals
- [ ] **Goals Management** (`/orgs/[orgId]/training-goals`):
  - [ ] List all org goals
  - [ ] Create/edit goals (ADMIN+)
  - [ ] Assign goals to members
  - [ ] Goal progress tracking
- [ ] **User Goals** (`/users/[userId]/goals`):
  - [ ] Personal goal dashboard
  - [ ] Goal status updates
  - [ ] Completion tracking

### 3.5 Certifications
- [ ] **Certification Management** (`/users/[userId]/certifications`):
  - [ ] Upload new certifications
  - [ ] View certification status
  - [ ] Download certification files
- [ ] **Admin Certification Review** (`/orgs/[orgId]/certifications`):
  - [ ] Pending certifications list
  - [ ] Approve/reject interface
  - [ ] Certification history

### 3.6 Member Management
- [ ] **Member Profiles** (`/orgs/[orgId]/members/[userId]`):
  - [ ] Member overview with skills
  - [ ] Goal progress
  - [ ] Certification history
  - [ ] Activity timeline

## Phase 4: UI Components

### 4.1 Core Components
- [ ] `SkillTag` - Skill pill with level stars
- [ ] `GoalCard` - Training goal card with status
- [ ] `CertificationRow` - Certification with status and actions
- [ ] `ProgressChart` - Donut chart for completion %
- [ ] `StatusBadge` - Color-coded status indicators
- [ ] `LevelIndicator` - Skill level visualization

### 4.2 Form Components
- [ ] `SkillForm` - Add/edit skills
- [ ] `GoalForm` - Create/edit training goals
- [ ] `CertificationUpload` - File upload with validation
- [ ] `UserSkillForm` - Update personal skills

### 4.3 Data Display
- [ ] `SkillsGrid` - Skills catalog display
- [ ] `GoalsTable` - Goals list with filtering
- [ ] `CertificationsList` - Certifications with actions
- [ ] `MemberList` - Members with skills overview

### 4.4 Charts & Analytics
- [ ] `ProgressRing` - Circular progress indicator
- [ ] `SkillsChart` - Skills distribution visualization
- [ ] `GoalsChart` - Goal completion trends
- [ ] `ActivityFeed` - Recent activity timeline

## Phase 5: API Integration

### 5.1 Frontend API Routes
- [ ] Create `/api/skills/[...path]` proxy route
- [ ] Create `/api/training-goals/[...path]` proxy route
- [ ] Create `/api/certifications/[...path]` proxy route
- [ ] Add error handling and loading states

### 5.2 Data Fetching
- [ ] Implement React Query for data caching
- [ ] Add optimistic updates for better UX
- [ ] Handle loading and error states
- [ ] Implement real-time updates where needed

## Phase 6: Email Notifications

### 6.1 Email Templates
- [ ] Goal assignment notification
- [ ] Certification approval/rejection
- [ ] Goal completion celebration
- [ ] Welcome email for new members

### 6.2 Email Service Integration
- [ ] Extend existing email service
- [ ] Add email triggers for key events
- [ ] Test email delivery via MailHog

## Phase 7: Testing & Quality Assurance

### 7.1 Backend Testing
- [ ] Unit tests for all services
- [ ] Integration tests for API endpoints
- [ ] RBAC testing for all roles
- [ ] File upload testing

### 7.2 Frontend Testing
- [ ] Component unit tests
- [ ] Page integration tests
- [ ] E2E tests for critical flows
- [ ] Responsive design testing

### 7.3 Smoke Tests
- [ ] Update existing smoke tests
- [ ] Add SkillBoard-specific test scenarios
- [ ] Test all user roles and permissions

## Phase 8: Data Seeding & Demo

### 8.1 Seed Data
- [ ] Create sample organizations (Acme Corp, Globex Inc)
- [ ] Add users with different roles
- [ ] Create sample skills (Programming, Design, Marketing, etc.)
- [ ] Add sample training goals
- [ ] Create sample certifications (some pending approval)

### 8.2 Demo Scenarios
- [ ] Member onboarding flow
- [ ] Admin goal creation and assignment
- [ ] Certification upload and approval
- [ ] Progress tracking and reporting

## Phase 9: Polish & Optimization

### 9.1 Performance
- [ ] Optimize database queries
- [ ] Implement pagination for large lists
- [ ] Add caching for frequently accessed data
- [ ] Optimize bundle size

### 9.2 UX Improvements
- [ ] Add loading skeletons
- [ ] Implement error boundaries
- [ ] Add success/error toasts
- [ ] Improve mobile responsiveness

### 9.3 Accessibility
- [ ] Add ARIA labels
- [ ] Ensure keyboard navigation
- [ ] Test with screen readers
- [ ] Add focus management

## Phase 10: Documentation & Deployment

### 10.1 Documentation
- [ ] API documentation
- [ ] User guides
- [ ] Admin documentation
- [ ] Development setup guide

### 10.2 Deployment
- [ ] Update Docker configuration
- [ ] Add environment variables
- [ ] Test production build
- [ ] Deploy to staging environment

## Acceptance Criteria

### Core Functionality
- [ ] Users can log in and access their dashboard
- [ ] Members can update their skills and upload certifications
- [ ] Admins can create training goals and approve certifications
- [ ] Dashboards show accurate progress and statistics
- [ ] RBAC is properly enforced across all features

### Data Integrity
- [ ] All data is properly scoped by organization
- [ ] Foreign key relationships are maintained
- [ ] Audit logs track important actions
- [ ] File uploads are secure and validated

### User Experience
- [ ] UI is responsive and works on mobile
- [ ] Loading states provide good feedback
- [ ] Error handling is user-friendly
- [ ] Navigation is intuitive

### Integration
- [ ] Existing auth and invite flows still work
- [ ] Email notifications are sent correctly
- [ ] File storage integration works
- [ ] All smoke tests pass

## Stretch Goals

### Gamification
- [ ] Badge system for skill achievements
- [ ] Leaderboards for goal completion
- [ ] Achievement notifications

### Advanced Features
- [ ] CSV export for progress reports
- [ ] Advanced filtering and search
- [ ] Bulk operations for admins
- [ ] API rate limiting

### Mobile App
- [ ] React Native mobile app
- [ ] Push notifications
- [ ] Offline capability

## Timeline Estimate

- **Phase 1-2 (Backend)**: 2-3 weeks
- **Phase 3-4 (Frontend)**: 3-4 weeks
- **Phase 5-6 (Integration)**: 1-2 weeks
- **Phase 7-8 (Testing & Demo)**: 1 week
- **Phase 9-10 (Polish & Deploy)**: 1 week

**Total Estimated Time**: 8-11 weeks

## Risk Mitigation

### Technical Risks
- **Database Performance**: Add proper indexes and pagination
- **File Upload Security**: Implement strict validation and virus scanning
- **RBAC Complexity**: Thorough testing of all permission combinations

### Timeline Risks
- **Scope Creep**: Stick to MVP features, defer stretch goals
- **Integration Issues**: Early testing of external dependencies
- **UI Complexity**: Start with basic components, enhance iteratively

## Success Metrics

- [ ] All acceptance criteria met
- [ ] Performance benchmarks achieved
- [ ] Security audit passed
- [ ] User acceptance testing completed
- [ ] Documentation complete and accurate

---

*This plan will be updated as development progresses and requirements evolve.*
