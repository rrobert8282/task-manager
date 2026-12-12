-- Sessions can be ended, passwords reset by email, and deleting a user takes everything of theirs along.

ALTER TABLE users ADD COLUMN token_version integer NOT NULL DEFAULT 0;

CREATE TABLE password_reset (
  user_id integer PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  token_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE tasks DROP CONSTRAINT tasks_user_id_fkey, ADD CONSTRAINT tasks_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE app_state DROP CONSTRAINT app_state_user_id_fkey, ADD CONSTRAINT app_state_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE buddy_invite DROP CONSTRAINT buddy_invite_sender_id_fkey, ADD CONSTRAINT buddy_invite_sender_id_fkey FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE buddy_link DROP CONSTRAINT buddy_link_user_a_id_fkey, ADD CONSTRAINT buddy_link_user_a_id_fkey FOREIGN KEY (user_a_id) REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE buddy_link DROP CONSTRAINT buddy_link_user_b_id_fkey, ADD CONSTRAINT buddy_link_user_b_id_fkey FOREIGN KEY (user_b_id) REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE task_comment DROP CONSTRAINT task_comment_author_id_fkey, ADD CONSTRAINT task_comment_author_id_fkey FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE CASCADE;
