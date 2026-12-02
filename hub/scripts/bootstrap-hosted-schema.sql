-- Bootstrap only an empty hosted project from the current canonical models.
-- All application reads/writes go through the authenticated hub.
CREATE TABLE households (
	id UUID NOT NULL, 
	name TEXT NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	deleted_at TIMESTAMP WITH TIME ZONE, 
	sync_version INTEGER NOT NULL, 
	sync_status VARCHAR NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE beta_waitlist (
	name VARCHAR(80), 
	preferred_theme VARCHAR(32), 
	id UUID NOT NULL, 
	email TEXT NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	status VARCHAR(20) NOT NULL, 
	referral_code TEXT NOT NULL, 
	referred_by TEXT, 
	household_id TEXT NOT NULL, 
	position INTEGER NOT NULL, 
	premium_code TEXT, 
	premium_months INTEGER NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT ck_waitlist_theme CHECK (preferred_theme IS NULL OR preferred_theme IN ('charcoal_sage', 'ivory_forest', 'midnight_lavender')), 
	CONSTRAINT uq_beta_waitlist_email UNIQUE (email), 
	CONSTRAINT uq_beta_waitlist_referral_code UNIQUE (referral_code), 
	CONSTRAINT ck_beta_waitlist_status CHECK (status IN ('pending', 'invited', 'active', 'unsubscribed'))
);

CREATE TABLE referral_codes (
	id UUID NOT NULL, 
	code TEXT NOT NULL, 
	profile_id TEXT NOT NULL, 
	household_id TEXT NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	uses_count INTEGER NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT uq_referral_codes_code UNIQUE (code), 
	CONSTRAINT uq_referral_codes_profile_household UNIQUE (profile_id, household_id)
);

CREATE TABLE sync_outbox (
	id UUID NOT NULL, 
	table_name TEXT NOT NULL, 
	record_id UUID NOT NULL, 
	operation VARCHAR(10) NOT NULL, 
	payload JSON NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	retry_count INTEGER NOT NULL, 
	last_error TEXT, 
	processed_at TIMESTAMP WITH TIME ZONE, 
	PRIMARY KEY (id), 
	CONSTRAINT ck_sync_outbox_operation CHECK (operation IN ('insert', 'update', 'delete'))
);

CREATE TABLE sync_cursors (
	id UUID NOT NULL, 
	table_name TEXT NOT NULL, 
	last_synced_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	last_sync_version INTEGER NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (table_name)
);

CREATE TABLE support_tickets (
	id UUID NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	subject VARCHAR(120) NOT NULL, 
	message TEXT NOT NULL, 
	contact VARCHAR(254), 
	category VARCHAR(20) NOT NULL, 
	status VARCHAR(20) NOT NULL, 
	resolved_at TIMESTAMP WITH TIME ZONE, 
	PRIMARY KEY (id), 
	CONSTRAINT ck_support_tickets_category CHECK (category IN ('general', 'bug', 'privacy', 'ai', 'billing', 'feature')), 
	CONSTRAINT ck_support_tickets_status CHECK (status IN ('open', 'closed'))
);

CREATE TABLE profiles (
	id UUID NOT NULL, 
	email TEXT NOT NULL, 
	display_name TEXT NOT NULL, 
	role VARCHAR(20) NOT NULL, 
	avatar_url TEXT, 
	timezone VARCHAR(100) NOT NULL, 
	locale VARCHAR(10) NOT NULL, 
	household_id UUID NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	deleted_at TIMESTAMP WITH TIME ZONE, 
	sync_version INTEGER NOT NULL, 
	sync_status VARCHAR NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT ck_profiles_role CHECK (role IN ('member', 'admin')), 
	CONSTRAINT ck_sync_status CHECK (sync_status IN ('synced', 'pending', 'conflict')), 
	FOREIGN KEY(household_id) REFERENCES households (id)
);

CREATE TABLE household_members (
	id UUID NOT NULL, 
	household_id UUID NOT NULL, 
	profile_id UUID NOT NULL, 
	role VARCHAR(20) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	deleted_at TIMESTAMP WITH TIME ZONE, 
	sync_version INTEGER NOT NULL, 
	sync_status VARCHAR NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT ck_household_members_role CHECK (role IN ('member', 'admin')), 
	CONSTRAINT ck_sync_status CHECK (sync_status IN ('synced', 'pending', 'conflict')), 
	FOREIGN KEY(household_id) REFERENCES households (id), 
	FOREIGN KEY(profile_id) REFERENCES profiles (id)
);

CREATE TABLE devices (
	id UUID NOT NULL, 
	profile_id UUID NOT NULL, 
	name TEXT NOT NULL, 
	platform VARCHAR(30) NOT NULL, 
	device_token TEXT, 
	last_seen_at TIMESTAMP WITH TIME ZONE, 
	is_active BOOLEAN NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	deleted_at TIMESTAMP WITH TIME ZONE, 
	sync_version INTEGER NOT NULL, 
	sync_status VARCHAR NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT ck_devices_platform CHECK (platform IN ('linux_hub', 'tablet', 'iphone', 'mobile', 'web')), 
	CONSTRAINT ck_sync_status CHECK (sync_status IN ('synced', 'pending', 'conflict')), 
	FOREIGN KEY(profile_id) REFERENCES profiles (id)
);

CREATE TABLE calendar_events (
	id UUID NOT NULL, 
	household_id UUID NOT NULL, 
	created_by_id UUID NOT NULL, 
	title TEXT NOT NULL, 
	description TEXT, 
	category VARCHAR(30) NOT NULL, 
	location TEXT, 
	start_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	end_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	is_all_day BOOLEAN NOT NULL, 
	recurrence_freq VARCHAR(10) NOT NULL, 
	recurrence_rule JSON, 
	recurrence_parent_id UUID, 
	reminder_minutes JSON, 
	color TEXT, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	deleted_at TIMESTAMP WITH TIME ZONE, 
	sync_version INTEGER NOT NULL, 
	sync_status VARCHAR NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT ck_calendar_events_category CHECK (category IN ('school', 'sports', 'homework', 'appointment', 'birthday', 'family', 'business', 'project')), 
	CONSTRAINT ck_calendar_events_recurrence_freq CHECK (recurrence_freq IN ('none', 'daily', 'weekly', 'monthly')), 
	CONSTRAINT ck_sync_status CHECK (sync_status IN ('synced', 'pending', 'conflict')), 
	FOREIGN KEY(household_id) REFERENCES households (id), 
	FOREIGN KEY(created_by_id) REFERENCES profiles (id), 
	FOREIGN KEY(recurrence_parent_id) REFERENCES calendar_events (id)
);

CREATE TABLE daily_plans (
	id UUID NOT NULL, 
	profile_id UUID NOT NULL, 
	plan_date DATE NOT NULL, 
	generated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	ai_model TEXT NOT NULL, 
	summary TEXT, 
	is_manual_override BOOLEAN NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	deleted_at TIMESTAMP WITH TIME ZONE, 
	sync_version INTEGER NOT NULL, 
	sync_status VARCHAR NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(profile_id) REFERENCES profiles (id)
);

CREATE TABLE books (
	id UUID NOT NULL, 
	profile_id UUID NOT NULL, 
	title TEXT NOT NULL, 
	author TEXT, 
	total_pages INTEGER NOT NULL, 
	current_page INTEGER NOT NULL, 
	is_active BOOLEAN NOT NULL, 
	started_at TIMESTAMP WITH TIME ZONE, 
	completed_at TIMESTAMP WITH TIME ZONE, 
	cover_url TEXT, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	deleted_at TIMESTAMP WITH TIME ZONE, 
	sync_version INTEGER NOT NULL, 
	sync_status VARCHAR NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(profile_id) REFERENCES profiles (id)
);

CREATE TABLE reading_streaks (
	id UUID NOT NULL, 
	profile_id UUID NOT NULL, 
	current_streak INTEGER NOT NULL, 
	longest_streak INTEGER NOT NULL, 
	last_read_date DATE, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	deleted_at TIMESTAMP WITH TIME ZONE, 
	sync_version INTEGER NOT NULL, 
	sync_status VARCHAR NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (profile_id), 
	FOREIGN KEY(profile_id) REFERENCES profiles (id)
);

CREATE TABLE screen_time_policies (
	id UUID NOT NULL, 
	profile_id UUID NOT NULL, 
	app_identifier TEXT NOT NULL, 
	app_display_name TEXT NOT NULL, 
	daily_limit_minutes INTEGER NOT NULL, 
	earned_minutes INTEGER NOT NULL, 
	used_minutes INTEGER NOT NULL, 
	reset_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	is_enabled BOOLEAN NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	deleted_at TIMESTAMP WITH TIME ZONE, 
	sync_version INTEGER NOT NULL, 
	sync_status VARCHAR NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(profile_id) REFERENCES profiles (id)
);

CREATE TABLE activity_snapshots (
	id UUID NOT NULL, 
	profile_id UUID NOT NULL, 
	captured_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	app_name TEXT NOT NULL, 
	window_title TEXT, 
	is_idle BOOLEAN NOT NULL, 
	idle_seconds INTEGER NOT NULL, 
	session_type VARCHAR(20), 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	deleted_at TIMESTAMP WITH TIME ZONE, 
	sync_version INTEGER NOT NULL, 
	sync_status VARCHAR NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(profile_id) REFERENCES profiles (id)
);

CREATE TABLE productivity_reports (
	id UUID NOT NULL, 
	profile_id UUID NOT NULL, 
	report_type TEXT NOT NULL, 
	period_start DATE NOT NULL, 
	period_end DATE NOT NULL, 
	focus_score NUMERIC(5, 2), 
	total_focus_minutes INTEGER NOT NULL, 
	total_idle_minutes INTEGER NOT NULL, 
	coding_minutes INTEGER NOT NULL, 
	study_minutes INTEGER NOT NULL, 
	reading_minutes INTEGER NOT NULL, 
	top_apps JSON, 
	recommendations JSON, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	deleted_at TIMESTAMP WITH TIME ZONE, 
	sync_version INTEGER NOT NULL, 
	sync_status VARCHAR NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(profile_id) REFERENCES profiles (id)
);

CREATE TABLE ai_conversations (
	id UUID NOT NULL, 
	profile_id UUID NOT NULL, 
	title TEXT, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	deleted_at TIMESTAMP WITH TIME ZONE, 
	sync_version INTEGER NOT NULL, 
	sync_status VARCHAR NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(profile_id) REFERENCES profiles (id)
);

CREATE TABLE ai_memory (
	id UUID NOT NULL, 
	profile_id UUID NOT NULL, 
	category VARCHAR(20) NOT NULL, 
	key TEXT NOT NULL, 
	value JSON NOT NULL, 
	importance INTEGER NOT NULL, 
	is_archived BOOLEAN NOT NULL, 
	last_accessed_at TIMESTAMP WITH TIME ZONE, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	deleted_at TIMESTAMP WITH TIME ZONE, 
	sync_version INTEGER NOT NULL, 
	sync_status VARCHAR NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT ck_ai_memory_category CHECK (category IN ('goal', 'habit', 'book', 'school', 'sport', 'business', 'project', 'deadline', 'preference', 'family')), 
	CONSTRAINT ck_ai_memory_importance CHECK (importance BETWEEN 1 AND 10), 
	CONSTRAINT ck_sync_status CHECK (sync_status IN ('synced', 'pending', 'conflict')), 
	FOREIGN KEY(profile_id) REFERENCES profiles (id)
);

CREATE TABLE ai_settings (
	id UUID NOT NULL, 
	profile_id UUID NOT NULL, 
	active_model TEXT NOT NULL, 
	fallback_models JSON NOT NULL, 
	temperature NUMERIC(3, 2) NOT NULL, 
	max_tokens INTEGER NOT NULL, 
	proactive_enabled BOOLEAN NOT NULL, 
	morning_plan_time TIME WITHOUT TIME ZONE NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	deleted_at TIMESTAMP WITH TIME ZONE, 
	sync_version INTEGER NOT NULL, 
	sync_status VARCHAR NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (profile_id), 
	FOREIGN KEY(profile_id) REFERENCES profiles (id)
);

CREATE TABLE aisummary (
	id UUID NOT NULL, 
	profile_id UUID NOT NULL, 
	period_type VARCHAR(10) NOT NULL, 
	period_start DATE NOT NULL, 
	period_end DATE NOT NULL, 
	content TEXT NOT NULL, 
	ai_model TEXT NOT NULL, 
	source_message_count INTEGER NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	deleted_at TIMESTAMP WITH TIME ZONE, 
	sync_version INTEGER NOT NULL, 
	sync_status VARCHAR NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT ck_aisummary_period_type CHECK (period_type IN ('daily', 'weekly', 'monthly')), 
	CONSTRAINT uq_aisummary_profile_period UNIQUE (profile_id, period_type, period_start), 
	CONSTRAINT ck_sync_status CHECK (sync_status IN ('synced', 'pending', 'conflict')), 
	FOREIGN KEY(profile_id) REFERENCES profiles (id)
);

CREATE INDEX ix_aisummary_profile_period ON aisummary (profile_id, period_type);

CREATE TABLE goals (
	id UUID NOT NULL, 
	profile_id UUID NOT NULL, 
	household_id UUID NOT NULL, 
	title TEXT NOT NULL, 
	description TEXT, 
	motivation TEXT, 
	area VARCHAR(40) NOT NULL, 
	custom_area_label VARCHAR(100), 
	status VARCHAR(20) NOT NULL, 
	importance INTEGER NOT NULL, 
	target_date DATE, 
	progress_percent INTEGER NOT NULL, 
	is_completed BOOLEAN NOT NULL, 
	completed_at TIMESTAMP WITH TIME ZONE, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	deleted_at TIMESTAMP WITH TIME ZONE, 
	sync_version INTEGER NOT NULL, 
	sync_status VARCHAR NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT ck_goals_progress CHECK (progress_percent BETWEEN 0 AND 100), 
	CONSTRAINT ck_goals_importance CHECK (importance BETWEEN 1 AND 5), 
	CONSTRAINT ck_goals_area CHECK (area IN ('school', 'career', 'business', 'personal_growth', 'learning', 'health', 'creative', 'custom')), 
	CONSTRAINT ck_goals_status CHECK (status IN ('active', 'paused', 'completed', 'archived')), 
	CONSTRAINT ck_sync_status CHECK (sync_status IN ('synced', 'pending', 'conflict')), 
	FOREIGN KEY(profile_id) REFERENCES profiles (id), 
	FOREIGN KEY(household_id) REFERENCES households (id)
);

CREATE TABLE notifications (
	id UUID NOT NULL, 
	profile_id UUID NOT NULL, 
	type VARCHAR(30) NOT NULL, 
	title TEXT NOT NULL, 
	body TEXT NOT NULL, 
	data JSON, 
	is_read BOOLEAN NOT NULL, 
	read_at TIMESTAMP WITH TIME ZONE, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	deleted_at TIMESTAMP WITH TIME ZONE, 
	sync_version INTEGER NOT NULL, 
	sync_status VARCHAR NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT ck_notifications_type CHECK (type IN ('homework', 'reading', 'sports', 'appointment', 'distraction', 'long_session', 'deadline', 'milestone', 'focus', 'system')), 
	CONSTRAINT ck_sync_status CHECK (sync_status IN ('synced', 'pending', 'conflict')), 
	FOREIGN KEY(profile_id) REFERENCES profiles (id)
);

CREATE TABLE notification_preferences (
	id UUID NOT NULL, 
	profile_id UUID NOT NULL, 
	notification_type VARCHAR(30) NOT NULL, 
	is_enabled BOOLEAN NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT ck_notification_preferences_type CHECK (notification_type IN ('homework', 'reading', 'sports', 'appointment', 'distraction', 'long_session', 'deadline', 'milestone', 'focus', 'system')), 
	FOREIGN KEY(profile_id) REFERENCES profiles (id)
);

CREATE TABLE journal_entries (
	id UUID NOT NULL, 
	profile_id UUID NOT NULL, 
	entry_date DATE NOT NULL, 
	content TEXT NOT NULL, 
	content_format VARCHAR(20) NOT NULL, 
	revision_id INTEGER NOT NULL, 
	tags JSON, 
	entry_metadata JSON, 
	extraction_status VARCHAR(20) NOT NULL, 
	extraction_run_at TIMESTAMP WITH TIME ZONE, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	deleted_at TIMESTAMP WITH TIME ZONE, 
	sync_version INTEGER NOT NULL, 
	sync_status VARCHAR NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT ck_journal_entries_content_format CHECK (content_format IN ('markdown', 'blocks')), 
	CONSTRAINT ck_journal_entries_extraction_status CHECK (extraction_status IN ('pending', 'completed', 'failed', 'skipped')), 
	CONSTRAINT uq_journal_entries_profile_date UNIQUE (profile_id, entry_date), 
	CONSTRAINT ck_sync_status CHECK (sync_status IN ('synced', 'pending', 'conflict')), 
	FOREIGN KEY(profile_id) REFERENCES profiles (id)
);

CREATE TABLE user_settings (
	id UUID NOT NULL, 
	profile_id UUID NOT NULL, 
	settings JSON NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	deleted_at TIMESTAMP WITH TIME ZONE, 
	sync_version INTEGER NOT NULL, 
	sync_status VARCHAR NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (profile_id), 
	FOREIGN KEY(profile_id) REFERENCES profiles (id)
);

CREATE TABLE focus_blocklists (
	id UUID NOT NULL, 
	profile_id UUID NOT NULL, 
	entry_type VARCHAR(20) NOT NULL, 
	pattern TEXT NOT NULL, 
	is_active BOOLEAN NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	deleted_at TIMESTAMP WITH TIME ZONE, 
	sync_version INTEGER NOT NULL, 
	sync_status VARCHAR NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT ck_focus_blocklists_entry_type CHECK (entry_type IN ('application', 'website', 'category')), 
	CONSTRAINT ck_sync_status CHECK (sync_status IN ('synced', 'pending', 'conflict')), 
	FOREIGN KEY(profile_id) REFERENCES profiles (id)
);

CREATE TABLE health_entries (
	id UUID NOT NULL, 
	household_id UUID NOT NULL, 
	profile_id UUID NOT NULL, 
	sleep_hours NUMERIC(4, 2), 
	hrv INTEGER, 
	readiness INTEGER, 
	note TEXT, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	deleted_at TIMESTAMP WITH TIME ZONE, 
	sync_version INTEGER NOT NULL, 
	sync_status VARCHAR NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT ck_sync_status CHECK (sync_status IN ('synced', 'pending', 'conflict')), 
	FOREIGN KEY(household_id) REFERENCES households (id), 
	FOREIGN KEY(profile_id) REFERENCES profiles (id)
);

CREATE TABLE agent_tasks (
	id UUID NOT NULL, 
	profile_id UUID NOT NULL, 
	household_id UUID, 
	title TEXT NOT NULL, 
	goal TEXT NOT NULL, 
	status VARCHAR(24) NOT NULL, 
	autonomy VARCHAR(10) NOT NULL, 
	plan_summary TEXT, 
	result_summary TEXT, 
	model TEXT, 
	error TEXT, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	deleted_at TIMESTAMP WITH TIME ZONE, 
	sync_version INTEGER NOT NULL, 
	sync_status VARCHAR NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT ck_agent_tasks_status CHECK (status IN ('planning', 'awaiting_approval', 'running', 'completed', 'failed', 'cancelled')), 
	CONSTRAINT ck_agent_tasks_autonomy CHECK (autonomy IN ('manual', 'auto')), 
	CONSTRAINT ck_sync_status CHECK (sync_status IN ('synced', 'pending', 'conflict')), 
	FOREIGN KEY(profile_id) REFERENCES profiles (id), 
	FOREIGN KEY(household_id) REFERENCES households (id)
);

CREATE TABLE product_records (
	id UUID NOT NULL, 
	profile_id UUID NOT NULL, 
	kind VARCHAR(40) NOT NULL, 
	payload JSON NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	deleted_at TIMESTAMP WITH TIME ZONE, 
	sync_version INTEGER NOT NULL, 
	sync_status VARCHAR NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT ck_sync_status CHECK (sync_status IN ('synced', 'pending', 'conflict')), 
	FOREIGN KEY(profile_id) REFERENCES profiles (id)
);

CREATE INDEX ix_product_records_profile_kind ON product_records (profile_id, kind);

CREATE TABLE tasks (
	id UUID NOT NULL, 
	household_id UUID NOT NULL, 
	owner_id UUID NOT NULL, 
	created_by_id UUID NOT NULL, 
	assigned_to_id UUID NOT NULL, 
	title TEXT NOT NULL, 
	description TEXT, 
	task_type VARCHAR(30) NOT NULL, 
	priority VARCHAR(10) NOT NULL, 
	status VARCHAR(20) NOT NULL, 
	deadline TIMESTAMP WITH TIME ZONE, 
	estimated_minutes INTEGER, 
	progress_percent INTEGER NOT NULL, 
	recurrence_freq VARCHAR(10) NOT NULL, 
	recurrence_rule JSON, 
	parent_notes TEXT, 
	is_private_note BOOLEAN NOT NULL, 
	completed_at TIMESTAMP WITH TIME ZONE, 
	goal_id UUID, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	deleted_at TIMESTAMP WITH TIME ZONE, 
	sync_version INTEGER NOT NULL, 
	sync_status VARCHAR NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT ck_tasks_progress CHECK (progress_percent BETWEEN 0 AND 100), 
	CONSTRAINT ck_tasks_task_type CHECK (task_type IN ('homework', 'reading', 'business', 'project', 'exercise', 'chore', 'appointment', 'personal')), 
	CONSTRAINT ck_tasks_priority CHECK (priority IN ('low', 'medium', 'high', 'urgent')), 
	CONSTRAINT ck_tasks_status CHECK (status IN ('pending', 'in_progress', 'completed', 'cancelled')), 
	CONSTRAINT ck_tasks_recurrence_freq CHECK (recurrence_freq IN ('none', 'daily', 'weekly', 'monthly')), 
	CONSTRAINT ck_sync_status CHECK (sync_status IN ('synced', 'pending', 'conflict')), 
	FOREIGN KEY(household_id) REFERENCES households (id), 
	FOREIGN KEY(owner_id) REFERENCES profiles (id), 
	FOREIGN KEY(created_by_id) REFERENCES profiles (id), 
	FOREIGN KEY(assigned_to_id) REFERENCES profiles (id), 
	FOREIGN KEY(goal_id) REFERENCES goals (id)
);

CREATE TABLE reading_sessions (
	id UUID NOT NULL, 
	book_id UUID NOT NULL, 
	profile_id UUID NOT NULL, 
	start_page INTEGER NOT NULL, 
	end_page INTEGER NOT NULL, 
	pages_read INTEGER NOT NULL, 
	duration_minutes INTEGER, 
	session_date DATE NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	deleted_at TIMESTAMP WITH TIME ZONE, 
	sync_version INTEGER NOT NULL, 
	sync_status VARCHAR NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(book_id) REFERENCES books (id), 
	FOREIGN KEY(profile_id) REFERENCES profiles (id)
);

CREATE TABLE book_notes (
	id UUID NOT NULL, 
	book_id UUID NOT NULL, 
	profile_id UUID NOT NULL, 
	page_number INTEGER, 
	content TEXT NOT NULL, 
	is_private BOOLEAN NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	deleted_at TIMESTAMP WITH TIME ZONE, 
	sync_version INTEGER NOT NULL, 
	sync_status VARCHAR NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(book_id) REFERENCES books (id), 
	FOREIGN KEY(profile_id) REFERENCES profiles (id)
);

CREATE TABLE screen_time_unlock_rules (
	id UUID NOT NULL, 
	policy_id UUID NOT NULL, 
	task_type VARCHAR(30) NOT NULL, 
	unlock_minutes INTEGER NOT NULL, 
	min_progress_percent INTEGER NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	deleted_at TIMESTAMP WITH TIME ZONE, 
	sync_version INTEGER NOT NULL, 
	sync_status VARCHAR NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(policy_id) REFERENCES screen_time_policies (id)
);

CREATE TABLE emergency_overrides (
	id UUID NOT NULL, 
	profile_id UUID NOT NULL, 
	policy_id UUID, 
	reason TEXT NOT NULL, 
	granted_minutes INTEGER NOT NULL, 
	status VARCHAR(20) NOT NULL, 
	confirmed_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	expires_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	deleted_at TIMESTAMP WITH TIME ZONE, 
	sync_version INTEGER NOT NULL, 
	sync_status VARCHAR NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT ck_emergency_overrides_status CHECK (status IN ('active', 'expired', 'revoked')), 
	CONSTRAINT ck_sync_status CHECK (sync_status IN ('synced', 'pending', 'conflict')), 
	FOREIGN KEY(profile_id) REFERENCES profiles (id), 
	FOREIGN KEY(policy_id) REFERENCES screen_time_policies (id)
);

CREATE TABLE ai_messages (
	id UUID NOT NULL, 
	conversation_id UUID NOT NULL, 
	role VARCHAR(20) NOT NULL, 
	content TEXT NOT NULL, 
	model TEXT, 
	token_count INTEGER, 
	prompt_tokens INTEGER, 
	completion_tokens INTEGER, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	deleted_at TIMESTAMP WITH TIME ZONE, 
	sync_version INTEGER NOT NULL, 
	sync_status VARCHAR NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT ck_ai_messages_role CHECK (role IN ('user', 'assistant', 'system')), 
	CONSTRAINT ck_sync_status CHECK (sync_status IN ('synced', 'pending', 'conflict')), 
	FOREIGN KEY(conversation_id) REFERENCES ai_conversations (id)
);

CREATE TABLE goal_milestones (
	id UUID NOT NULL, 
	goal_id UUID NOT NULL, 
	title TEXT NOT NULL, 
	description TEXT, 
	target_date DATE, 
	completed_at TIMESTAMP WITH TIME ZONE, 
	status VARCHAR(20) NOT NULL, 
	sort_order INTEGER NOT NULL, 
	progress_percent INTEGER NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	deleted_at TIMESTAMP WITH TIME ZONE, 
	sync_version INTEGER NOT NULL, 
	sync_status VARCHAR NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT ck_goal_milestones_progress CHECK (progress_percent BETWEEN 0 AND 100), 
	CONSTRAINT ck_goal_milestones_status CHECK (status IN ('pending', 'in_progress', 'completed')), 
	CONSTRAINT ck_sync_status CHECK (sync_status IN ('synced', 'pending', 'conflict')), 
	FOREIGN KEY(goal_id) REFERENCES goals (id)
);

CREATE TABLE agent_steps (
	id UUID NOT NULL, 
	agent_task_id UUID NOT NULL, 
	step_index INTEGER NOT NULL, 
	title TEXT NOT NULL, 
	rationale TEXT, 
	tool TEXT, 
	arguments JSON, 
	status VARCHAR(20) NOT NULL, 
	result JSON, 
	error TEXT, 
	started_at TIMESTAMP WITH TIME ZONE, 
	finished_at TIMESTAMP WITH TIME ZONE, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	deleted_at TIMESTAMP WITH TIME ZONE, 
	sync_version INTEGER NOT NULL, 
	sync_status VARCHAR NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT ck_agent_steps_status CHECK (status IN ('pending', 'running', 'completed', 'failed', 'skipped')), 
	CONSTRAINT ck_sync_status CHECK (sync_status IN ('synced', 'pending', 'conflict')), 
	FOREIGN KEY(agent_task_id) REFERENCES agent_tasks (id)
);

CREATE TABLE subtasks (
	id UUID NOT NULL, 
	task_id UUID NOT NULL, 
	title TEXT NOT NULL, 
	is_completed BOOLEAN NOT NULL, 
	sort_order INTEGER NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	deleted_at TIMESTAMP WITH TIME ZONE, 
	sync_version INTEGER NOT NULL, 
	sync_status VARCHAR NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(task_id) REFERENCES tasks (id)
);

CREATE TABLE task_dependencies (
	id UUID NOT NULL, 
	task_id UUID NOT NULL, 
	depends_on_task_id UUID NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT ck_task_dependency_no_self CHECK (task_id != depends_on_task_id), 
	FOREIGN KEY(task_id) REFERENCES tasks (id), 
	FOREIGN KEY(depends_on_task_id) REFERENCES tasks (id)
);

CREATE TABLE task_attachments (
	id UUID NOT NULL, 
	task_id UUID NOT NULL, 
	file_name TEXT NOT NULL, 
	storage_path TEXT NOT NULL, 
	mime_type TEXT NOT NULL, 
	size_bytes INTEGER NOT NULL, 
	uploaded_by_id UUID NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	deleted_at TIMESTAMP WITH TIME ZONE, 
	sync_version INTEGER NOT NULL, 
	sync_status VARCHAR NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(task_id) REFERENCES tasks (id), 
	FOREIGN KEY(uploaded_by_id) REFERENCES profiles (id)
);

CREATE TABLE schedule_blocks (
	id UUID NOT NULL, 
	daily_plan_id UUID NOT NULL, 
	block_type VARCHAR(20) NOT NULL, 
	title TEXT NOT NULL, 
	start_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	end_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	task_id UUID, 
	event_id UUID, 
	sort_order INTEGER NOT NULL, 
	is_flexible BOOLEAN NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	deleted_at TIMESTAMP WITH TIME ZONE, 
	sync_version INTEGER NOT NULL, 
	sync_status VARCHAR NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT ck_schedule_blocks_block_type CHECK (block_type IN ('task', 'reading', 'exercise', 'break', 'free', 'focus', 'event')), 
	CONSTRAINT ck_sync_status CHECK (sync_status IN ('synced', 'pending', 'conflict')), 
	FOREIGN KEY(daily_plan_id) REFERENCES daily_plans (id), 
	FOREIGN KEY(task_id) REFERENCES tasks (id), 
	FOREIGN KEY(event_id) REFERENCES calendar_events (id)
);

CREATE TABLE focus_sessions (
	id UUID NOT NULL, 
	profile_id UUID NOT NULL, 
	status VARCHAR(20) NOT NULL, 
	started_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	ended_at TIMESTAMP WITH TIME ZONE, 
	planned_minutes INTEGER, 
	task_id UUID, 
	ai_triggered BOOLEAN NOT NULL, 
	interruption_count INTEGER NOT NULL, 
	session_payload JSON, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	deleted_at TIMESTAMP WITH TIME ZONE, 
	sync_version INTEGER NOT NULL, 
	sync_status VARCHAR NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT ck_focus_sessions_status CHECK (status IN ('active', 'paused', 'completed', 'cancelled')), 
	CONSTRAINT ck_sync_status CHECK (sync_status IN ('synced', 'pending', 'conflict')), 
	FOREIGN KEY(profile_id) REFERENCES profiles (id), 
	FOREIGN KEY(task_id) REFERENCES tasks (id)
);

CREATE TABLE unlock_requests (
	id UUID NOT NULL, 
	profile_id UUID NOT NULL, 
	policy_id UUID NOT NULL, 
	task_id UUID, 
	requested_minutes INTEGER NOT NULL, 
	status VARCHAR(20) NOT NULL, 
	resolved_at TIMESTAMP WITH TIME ZONE, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	deleted_at TIMESTAMP WITH TIME ZONE, 
	sync_version INTEGER NOT NULL, 
	sync_status VARCHAR NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT ck_unlock_requests_status CHECK (status IN ('pending', 'approved', 'denied', 'expired')), 
	CONSTRAINT ck_sync_status CHECK (sync_status IN ('synced', 'pending', 'conflict')), 
	FOREIGN KEY(profile_id) REFERENCES profiles (id), 
	FOREIGN KEY(policy_id) REFERENCES screen_time_policies (id), 
	FOREIGN KEY(task_id) REFERENCES tasks (id)
);

CREATE TABLE habits (
	id UUID NOT NULL, 
	profile_id UUID NOT NULL, 
	household_id UUID NOT NULL, 
	created_by_id UUID NOT NULL, 
	title TEXT NOT NULL, 
	description TEXT, 
	category VARCHAR(30) NOT NULL, 
	frequency VARCHAR(20) NOT NULL, 
	custom_rule TEXT, 
	target_days INTEGER, 
	reminder_time TIMESTAMP WITH TIME ZONE, 
	status VARCHAR(20) NOT NULL, 
	progress_percent INTEGER NOT NULL, 
	started_at DATE NOT NULL, 
	completed_at TIMESTAMP WITH TIME ZONE, 
	current_streak INTEGER NOT NULL, 
	longest_streak INTEGER NOT NULL, 
	last_completed_date DATE, 
	goal_id UUID, 
	task_template_id UUID, 
	journal_entry_id UUID, 
	auto_journal_prompt TEXT, 
	habit_metadata JSON, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	deleted_at TIMESTAMP WITH TIME ZONE, 
	sync_version INTEGER NOT NULL, 
	sync_status VARCHAR NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT ck_habits_progress CHECK (progress_percent BETWEEN 0 AND 100), 
	CONSTRAINT ck_habits_frequency CHECK (frequency IN ('daily', 'weekly', 'monthly', 'custom')), 
	CONSTRAINT ck_habits_status CHECK (status IN ('active', 'paused', 'completed', 'archived')), 
	CONSTRAINT ck_habits_category CHECK (category IN ('health', 'learning', 'productivity', 'creative', 'mindfulness', 'social', 'custom')), 
	CONSTRAINT ck_sync_status CHECK (sync_status IN ('synced', 'pending', 'conflict')), 
	FOREIGN KEY(profile_id) REFERENCES profiles (id), 
	FOREIGN KEY(household_id) REFERENCES households (id), 
	FOREIGN KEY(created_by_id) REFERENCES profiles (id), 
	FOREIGN KEY(goal_id) REFERENCES goals (id), 
	FOREIGN KEY(task_template_id) REFERENCES tasks (id), 
	FOREIGN KEY(journal_entry_id) REFERENCES journal_entries (id)
);

CREATE TABLE focus_interruptions (
	id UUID NOT NULL, 
	focus_session_id UUID NOT NULL, 
	source TEXT NOT NULL, 
	source_type VARCHAR(20) NOT NULL, 
	occurred_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	duration_seconds INTEGER, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	deleted_at TIMESTAMP WITH TIME ZONE, 
	sync_version INTEGER NOT NULL, 
	sync_status VARCHAR NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(focus_session_id) REFERENCES focus_sessions (id)
);

CREATE TABLE habit_completions (
	id UUID NOT NULL, 
	habit_id UUID NOT NULL, 
	profile_id UUID NOT NULL, 
	completion_date DATE NOT NULL, 
	completed_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	task_id UUID, 
	note TEXT, 
	mood INTEGER, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	deleted_at TIMESTAMP WITH TIME ZONE, 
	sync_version INTEGER NOT NULL, 
	sync_status VARCHAR NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT ck_habit_completions_mood CHECK (mood BETWEEN 1 AND 5), 
	CONSTRAINT ck_sync_status CHECK (sync_status IN ('synced', 'pending', 'conflict')), 
	FOREIGN KEY(habit_id) REFERENCES habits (id), 
	FOREIGN KEY(profile_id) REFERENCES profiles (id), 
	FOREIGN KEY(task_id) REFERENCES tasks (id)
);

ALTER TABLE public."activity_snapshots" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public."activity_snapshots" FROM anon, authenticated;

GRANT ALL ON TABLE public."activity_snapshots" TO service_role;

ALTER TABLE public."agent_steps" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public."agent_steps" FROM anon, authenticated;

GRANT ALL ON TABLE public."agent_steps" TO service_role;

ALTER TABLE public."agent_tasks" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public."agent_tasks" FROM anon, authenticated;

GRANT ALL ON TABLE public."agent_tasks" TO service_role;

ALTER TABLE public."ai_conversations" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public."ai_conversations" FROM anon, authenticated;

GRANT ALL ON TABLE public."ai_conversations" TO service_role;

ALTER TABLE public."ai_memory" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public."ai_memory" FROM anon, authenticated;

GRANT ALL ON TABLE public."ai_memory" TO service_role;

ALTER TABLE public."ai_messages" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public."ai_messages" FROM anon, authenticated;

GRANT ALL ON TABLE public."ai_messages" TO service_role;

ALTER TABLE public."ai_settings" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public."ai_settings" FROM anon, authenticated;

GRANT ALL ON TABLE public."ai_settings" TO service_role;

ALTER TABLE public."aisummary" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public."aisummary" FROM anon, authenticated;

GRANT ALL ON TABLE public."aisummary" TO service_role;

ALTER TABLE public."beta_waitlist" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public."beta_waitlist" FROM anon, authenticated;

GRANT ALL ON TABLE public."beta_waitlist" TO service_role;

ALTER TABLE public."book_notes" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public."book_notes" FROM anon, authenticated;

GRANT ALL ON TABLE public."book_notes" TO service_role;

ALTER TABLE public."books" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public."books" FROM anon, authenticated;

GRANT ALL ON TABLE public."books" TO service_role;

ALTER TABLE public."calendar_events" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public."calendar_events" FROM anon, authenticated;

GRANT ALL ON TABLE public."calendar_events" TO service_role;

ALTER TABLE public."daily_plans" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public."daily_plans" FROM anon, authenticated;

GRANT ALL ON TABLE public."daily_plans" TO service_role;

ALTER TABLE public."devices" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public."devices" FROM anon, authenticated;

GRANT ALL ON TABLE public."devices" TO service_role;

ALTER TABLE public."emergency_overrides" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public."emergency_overrides" FROM anon, authenticated;

GRANT ALL ON TABLE public."emergency_overrides" TO service_role;

ALTER TABLE public."focus_blocklists" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public."focus_blocklists" FROM anon, authenticated;

GRANT ALL ON TABLE public."focus_blocklists" TO service_role;

ALTER TABLE public."focus_interruptions" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public."focus_interruptions" FROM anon, authenticated;

GRANT ALL ON TABLE public."focus_interruptions" TO service_role;

ALTER TABLE public."focus_sessions" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public."focus_sessions" FROM anon, authenticated;

GRANT ALL ON TABLE public."focus_sessions" TO service_role;

ALTER TABLE public."goal_milestones" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public."goal_milestones" FROM anon, authenticated;

GRANT ALL ON TABLE public."goal_milestones" TO service_role;

ALTER TABLE public."goals" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public."goals" FROM anon, authenticated;

GRANT ALL ON TABLE public."goals" TO service_role;

ALTER TABLE public."habit_completions" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public."habit_completions" FROM anon, authenticated;

GRANT ALL ON TABLE public."habit_completions" TO service_role;

ALTER TABLE public."habits" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public."habits" FROM anon, authenticated;

GRANT ALL ON TABLE public."habits" TO service_role;

ALTER TABLE public."health_entries" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public."health_entries" FROM anon, authenticated;

GRANT ALL ON TABLE public."health_entries" TO service_role;

ALTER TABLE public."household_members" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public."household_members" FROM anon, authenticated;

GRANT ALL ON TABLE public."household_members" TO service_role;

ALTER TABLE public."households" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public."households" FROM anon, authenticated;

GRANT ALL ON TABLE public."households" TO service_role;

ALTER TABLE public."journal_entries" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public."journal_entries" FROM anon, authenticated;

GRANT ALL ON TABLE public."journal_entries" TO service_role;

ALTER TABLE public."notification_preferences" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public."notification_preferences" FROM anon, authenticated;

GRANT ALL ON TABLE public."notification_preferences" TO service_role;

ALTER TABLE public."notifications" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public."notifications" FROM anon, authenticated;

GRANT ALL ON TABLE public."notifications" TO service_role;

ALTER TABLE public."product_records" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public."product_records" FROM anon, authenticated;

GRANT ALL ON TABLE public."product_records" TO service_role;

ALTER TABLE public."productivity_reports" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public."productivity_reports" FROM anon, authenticated;

GRANT ALL ON TABLE public."productivity_reports" TO service_role;

ALTER TABLE public."profiles" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public."profiles" FROM anon, authenticated;

GRANT ALL ON TABLE public."profiles" TO service_role;

ALTER TABLE public."reading_sessions" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public."reading_sessions" FROM anon, authenticated;

GRANT ALL ON TABLE public."reading_sessions" TO service_role;

ALTER TABLE public."reading_streaks" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public."reading_streaks" FROM anon, authenticated;

GRANT ALL ON TABLE public."reading_streaks" TO service_role;

ALTER TABLE public."referral_codes" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public."referral_codes" FROM anon, authenticated;

GRANT ALL ON TABLE public."referral_codes" TO service_role;

ALTER TABLE public."schedule_blocks" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public."schedule_blocks" FROM anon, authenticated;

GRANT ALL ON TABLE public."schedule_blocks" TO service_role;

ALTER TABLE public."screen_time_policies" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public."screen_time_policies" FROM anon, authenticated;

GRANT ALL ON TABLE public."screen_time_policies" TO service_role;

ALTER TABLE public."screen_time_unlock_rules" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public."screen_time_unlock_rules" FROM anon, authenticated;

GRANT ALL ON TABLE public."screen_time_unlock_rules" TO service_role;

ALTER TABLE public."subtasks" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public."subtasks" FROM anon, authenticated;

GRANT ALL ON TABLE public."subtasks" TO service_role;

ALTER TABLE public."support_tickets" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public."support_tickets" FROM anon, authenticated;

GRANT ALL ON TABLE public."support_tickets" TO service_role;

ALTER TABLE public."sync_cursors" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public."sync_cursors" FROM anon, authenticated;

GRANT ALL ON TABLE public."sync_cursors" TO service_role;

ALTER TABLE public."sync_outbox" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public."sync_outbox" FROM anon, authenticated;

GRANT ALL ON TABLE public."sync_outbox" TO service_role;

ALTER TABLE public."task_attachments" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public."task_attachments" FROM anon, authenticated;

GRANT ALL ON TABLE public."task_attachments" TO service_role;

ALTER TABLE public."task_dependencies" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public."task_dependencies" FROM anon, authenticated;

GRANT ALL ON TABLE public."task_dependencies" TO service_role;

ALTER TABLE public."tasks" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public."tasks" FROM anon, authenticated;

GRANT ALL ON TABLE public."tasks" TO service_role;

ALTER TABLE public."unlock_requests" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public."unlock_requests" FROM anon, authenticated;

GRANT ALL ON TABLE public."unlock_requests" TO service_role;

ALTER TABLE public."user_settings" ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public."user_settings" FROM anon, authenticated;

GRANT ALL ON TABLE public."user_settings" TO service_role;

CREATE TABLE public.alembic_version (version_num VARCHAR(32) NOT NULL PRIMARY KEY);

INSERT INTO public.alembic_version VALUES ('20260930_personal_tasks');

ALTER TABLE public.alembic_version ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.alembic_version FROM anon, authenticated;

NOTIFY pgrst, 'reload schema';

-- Existing platform trigger helpers must not be exposed through RPC.
REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated;
