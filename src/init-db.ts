import { pool } from "./db.js";

async function init () {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS projects (
            id SERIAL PRIMARY KEY,
            name TEXT NOT NULL,
            description TEXT NOT NULL DEFAULT '',
            status TEXT NOT NULL DEFAULT 'todo',
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            CONSTRAINT project_status_check CHECK (status IN ('todo', 'in_progress', 'done'))
        );

        CREATE TABLE IF NOT EXISTS tasks (
            id SERIAL PRIMARY KEY,
            project_id INT NOT NULL,
            title TEXT NOT NULL,
            is_done BOOLEAN NOT NULL DEFAULT false,
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            CONSTRAINT fk_tasks_project_id FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE CASCADE
        );
    `)
    console.log("✅ Таблица projects и tasks готова");
    await pool.end();
}

init();
