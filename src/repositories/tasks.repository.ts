import { pool } from "../db.js";

export type TaskRowDb = {
    id: number,
    project_id: number,
    title: string,
    is_done: boolean,
    created_at: Date
}

export type NewTaskInput = {
    project_id: number,
    title: string,
    is_done?: boolean,
}

export type UpdateTaskIntput = {
    title: string,
    is_done: boolean
}

// Получение списка всех задач у опредленного проекта
export async function listTasks (id: number): Promise<TaskRowDb[]> {
    const { rows } = await pool.query<TaskRowDb>(
        `SELECT * FROM tasks WHERE project_id = $1;`, [id]
    )
    return rows;
}

// Создание задачи
export async function createTask (data: NewTaskInput): Promise<TaskRowDb> {
    const { rows } = await pool.query<TaskRowDb>(
        `INSERT INTO tasks (project_id, title, is_done)
         VALUES ($1, $2, COALESCE($3, false))
         RETURNING id, project_id, title, is_done, created_at;`,
         [data.project_id, data.title, data.is_done ?? null]
    );

    return rows[0]!;
}

// Получение задачи по id
export async function getTaskById(id: number, project_id: number): Promise<TaskRowDb | null> {
    const { rows } = await pool.query<TaskRowDb>(
        `SELECT * FROM tasks
         WHERE id = $1 AND project_id = $2`,
         [id, project_id]
    )

    return rows[0] ?? null;
}

// Обновление задачи

export async function updateTask (id: number, data: UpdateTaskIntput): Promise<TaskRowDb | null> {
    const { rows } = await pool.query<TaskRowDb>(
        `UPDATE tasks
         SET title = $2,
             is_done = $3
         WHERE id = $1
         RETURNING *`,
         [id, data.title, data.is_done]
    )
    return rows[0] ?? null;
}

// Удаление задачи

export async function deleteTask (id: number): Promise<boolean> {
    const res = await pool.query<TaskRowDb>(`DELETE FROM tasks WHERE id = $1`, [id]) 
    return res.rowCount === 1;
}
