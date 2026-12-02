"""Atomic task recurrence and dependency graph operations for PostgREST."""

from alembic import op

revision = "20261003_task_workflows"
down_revision = "20260930_personal_tasks"
branch_labels = None
depends_on = None

SQL = r"""
CREATE OR REPLACE FUNCTION public.orovi_task_workflow(p_action text, p_task uuid, p_owner uuid,
    p_payload jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE t public.tasks; n public.tasks; child jsonb; target uuid; BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended(p_owner::text, 0));
  SELECT * INTO t FROM public.tasks WHERE id=p_task AND owner_id=p_owner
    AND (deleted_at IS NULL OR p_action='restore')
    FOR UPDATE;
  IF NOT FOUND THEN RETURN NULL; END IF;
  IF p_action='dependencies' THEN
    FOR target IN SELECT value::text::uuid FROM jsonb_array_elements_text(p_payload->'ids') LOOP
      IF NOT EXISTS(SELECT 1 FROM tasks WHERE id=target AND owner_id=p_owner AND deleted_at IS
    NULL) THEN
        RAISE EXCEPTION 'workflow:dependency_not_found';
      END IF;
      IF target=p_task OR EXISTS(
        WITH RECURSIVE path(id) AS (
          SELECT target UNION SELECT d.depends_on_task_id FROM task_dependencies d JOIN path ON
    d.task_id=path.id
          JOIN tasks x ON x.id=d.task_id WHERE x.owner_id=p_owner AND x.deleted_at IS NULL
        ) SELECT 1 FROM path WHERE id=p_task
      ) THEN RAISE EXCEPTION 'workflow:dependency_cycle'; END IF;
    END LOOP;
    DELETE FROM task_dependencies WHERE task_id=p_task;
    INSERT INTO task_dependencies(id,task_id,depends_on_task_id,created_at)
      SELECT gen_random_uuid(),p_task,value::text::uuid, now() FROM
    jsonb_array_elements_text(p_payload->'ids');
  ELSIF p_action='restore' THEN
    IF EXISTS(
      WITH RECURSIVE path(id) AS (
        SELECT depends_on_task_id FROM task_dependencies WHERE task_id=p_task
        UNION
        SELECT d.depends_on_task_id FROM task_dependencies d JOIN path ON d.task_id=path.id
          JOIN tasks x ON x.id=d.task_id
          WHERE x.owner_id=p_owner AND (x.deleted_at IS NULL OR x.id=p_task)
      ) SELECT 1 FROM path WHERE id=p_task
    ) THEN RAISE EXCEPTION 'workflow:dependency_cycle'; END IF;
    UPDATE tasks SET deleted_at=NULL,updated_at=now(),sync_version=sync_version+1,
      sync_status='pending' WHERE id=p_task RETURNING * INTO t;
  ELSIF p_action='complete' THEN
    IF t.status<>'completed' THEN
      IF EXISTS(SELECT 1 FROM task_dependencies d JOIN tasks b ON b.id=d.depends_on_task_id
        WHERE d.task_id=p_task AND b.deleted_at IS NULL AND b.status<>'completed') THEN
        RAISE EXCEPTION 'workflow:task_blocked';
      END IF;
      IF t.sync_version<>(p_payload->>'version')::int THEN RAISE EXCEPTION
    'workflow:task_changed'; END IF;
      t := jsonb_populate_record(t,p_payload->'changes');
      IF p_payload->'next' IS NOT NULL AND p_payload->'next'<>'null'::jsonb THEN
        n := jsonb_populate_record(t,p_payload->'next');
        n.created_at := now(); n.updated_at := now(); n.deleted_at := NULL;
        n.sync_version := 1; n.sync_status := 'pending';
        IF NOT EXISTS(SELECT 1 FROM tasks WHERE id=n.id) THEN
          INSERT INTO tasks SELECT n.*;
          FOR child IN SELECT value FROM jsonb_array_elements(p_payload->'subtasks') LOOP
            INSERT INTO
    subtasks(id,task_id,title,is_completed,sort_order,created_at,updated_at,sync_version,sync_status)
            VALUES(gen_random_uuid(),n.id, child->>'title', false,(child->>'sort_order')::int,
    now(), now(),1,'pending');
          END LOOP;
        END IF;
      END IF;
      t.status := 'completed'; t.progress_percent := 100; t.completed_at := now();
      t.updated_at := now(); t.sync_version := t.sync_version+1; t.sync_status := 'pending';
      UPDATE tasks SET
    title=t.title,description=t.description,task_type=t.task_type,priority=t.priority,
        deadline=t.deadline,estimated_minutes=t.estimated_minutes,assigned_to_id=t.assigned_to_id,
        recurrence_freq=t.recurrence_freq,recurrence_rule=t.recurrence_rule,goal_id=t.goal_id,
        status=t.status,progress_percent=t.progress_percent,completed_at=t.completed_at,
        updated_at=t.updated_at,sync_version=t.sync_version,sync_status=t.sync_status WHERE
    id=p_task;
    END IF;
  ELSE RAISE EXCEPTION 'workflow:unknown_action'; END IF;
  RETURN to_jsonb(t);
END $$;
REVOKE ALL ON FUNCTION public.orovi_task_workflow(text,uuid,uuid,jsonb) FROM
    PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.orovi_task_workflow(text,uuid,uuid,jsonb) TO service_role;
NOTIFY pgrst, 'reload schema';
"""


def upgrade():
    if op.get_bind().dialect.name == "postgresql":
        op.execute(SQL)


def downgrade():
    if op.get_bind().dialect.name == "postgresql":
        op.execute("DROP FUNCTION public.orovi_task_workflow(text,uuid,uuid,jsonb)")
