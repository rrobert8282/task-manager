-- v2: clients name tasks by client_id, themes replace the old store, comments go with their task.

UPDATE tasks SET client_id = gen_random_uuid()::text WHERE client_id IS NULL;
ALTER TABLE tasks ALTER COLUMN client_id SET NOT NULL;
UPDATE tasks SET description = coalesce(description, ''), done = coalesce(done, false), repeats = coalesce(repeats, false), is_private = coalesce(is_private, false), is_shared = coalesce(is_shared, false);
ALTER TABLE tasks ALTER COLUMN description SET DEFAULT '', ALTER COLUMN done SET DEFAULT false, ALTER COLUMN repeats SET DEFAULT false, ALTER COLUMN is_private SET DEFAULT false, ALTER COLUMN is_shared SET DEFAULT false;

ALTER TABLE task_comment DROP CONSTRAINT IF EXISTS task_comment_task_id_fkey;
ALTER TABLE task_comment ADD CONSTRAINT task_comment_task_id_fkey FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE;
ALTER TABLE task_comment ALTER COLUMN created_at SET DEFAULT now();
ALTER TABLE buddy_invite ALTER COLUMN created_at SET DEFAULT now(), ALTER COLUMN used SET DEFAULT false;
ALTER TABLE buddy_link ALTER COLUMN created_at SET DEFAULT now();

INSERT INTO app_state (user_id, coins, equipped_json) SELECT id, 100, '{}' FROM users WHERE id NOT IN (SELECT user_id FROM app_state);
UPDATE app_state SET coins = coalesce(coins, 100);

-- Refund everything bought in the old store (packs are skipped: their pieces are refunded).
UPDATE app_state a SET coins = a.coins + r.total FROM (SELECT p.user_id, sum(s.cost) AS total FROM purchases p JOIN store_items s ON s.id = p.item_id WHERE s.item_type <> 'sprite_pack' GROUP BY p.user_id) r WHERE r.user_id = a.user_id;

DROP TABLE purchases;
DROP TABLE store_items;
DROP TYPE IF EXISTS itemtype;
CREATE TABLE purchases (
  user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  item_key text NOT NULL,
  PRIMARY KEY (user_id, item_key)
);

ALTER TABLE app_state ALTER COLUMN equipped_json DROP DEFAULT;
ALTER TABLE app_state ALTER COLUMN equipped_json TYPE jsonb USING '{}'::jsonb;
ALTER TABLE app_state ALTER COLUMN equipped_json SET DEFAULT '{}', ALTER COLUMN coins SET DEFAULT 100;

CREATE FUNCTION buddy_of(uid integer) RETURNS integer LANGUAGE sql STABLE AS $$ SELECT CASE WHEN user_a_id = uid THEN user_b_id ELSE user_a_id END FROM buddy_link WHERE uid IN (user_a_id, user_b_id) LIMIT 1 $$;

DROP TABLE IF EXISTS alembic_version;
