-- The schema the old FastAPI backend created. Does nothing on a database that already has it.

DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'tasktype') THEN CREATE TYPE tasktype AS ENUM ('daily', 'weekly', 'date'); END IF; END $$;
DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'itemtype') THEN CREATE TYPE itemtype AS ENUM ('app_bg', 'column_bg', 'task_bg', 'font', 'color_scheme', 'sprite_pack', 'sprite_piece'); END IF; END $$;

CREATE TABLE IF NOT EXISTS users (
  id serial PRIMARY KEY,
  email varchar NOT NULL UNIQUE,
  hashed_password varchar,
  username varchar NOT NULL,
  google_sub varchar UNIQUE
);

CREATE TABLE IF NOT EXISTS tasks (
  id serial PRIMARY KEY,
  client_id varchar(64),
  title varchar NOT NULL,
  description varchar,
  done boolean,
  task_type tasktype NOT NULL,
  repeats boolean,
  due_date date,
  is_private boolean,
  is_shared boolean,
  last_completed date,
  user_id integer NOT NULL REFERENCES users(id),
  CONSTRAINT uq_tasks_user_client_id UNIQUE (user_id, client_id)
);

CREATE TABLE IF NOT EXISTS store_items (
  id serial PRIMARY KEY,
  name varchar NOT NULL,
  description varchar,
  item_type itemtype NOT NULL,
  meta varchar,
  cost integer,
  css_value varchar NOT NULL,
  preview varchar,
  file_url varchar,
  is_animated boolean
);

CREATE TABLE IF NOT EXISTS purchases (
  id serial PRIMARY KEY,
  item_id integer NOT NULL REFERENCES store_items(id),
  user_id integer NOT NULL REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS app_state (
  id serial PRIMARY KEY,
  coins integer,
  equipped_json varchar,
  user_id integer NOT NULL UNIQUE REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS buddy_invite (
  id serial PRIMARY KEY,
  code varchar NOT NULL UNIQUE,
  sender_id integer NOT NULL REFERENCES users(id),
  used boolean,
  created_at timestamp
);

CREATE TABLE IF NOT EXISTS buddy_link (
  id serial PRIMARY KEY,
  user_a_id integer NOT NULL REFERENCES users(id),
  user_b_id integer NOT NULL REFERENCES users(id),
  created_at timestamp
);

CREATE TABLE IF NOT EXISTS task_comment (
  id serial PRIMARY KEY,
  task_id integer NOT NULL REFERENCES tasks(id),
  author_id integer NOT NULL REFERENCES users(id),
  emoji varchar,
  text varchar,
  created_at timestamp
);
