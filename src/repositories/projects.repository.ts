import { pool } from "../db.js";

// строка из таблицы projects
export type ProjectRowDb = {
    id: number,
    name: string,
    description: string,
    status: 'todo' | 'in_progress' | 'done',
    created_at: Date
}
// payload от клиента в req
export type NewProjectInput = {
    name: string,
    description?: string,
    status?: 'todo' | 'in_progress' | 'done'
}

// put обновление ВСЕХ полей
export type UpdateProjectInput = {
    name: string,
    description: string,
    status: 'todo' | 'in_progress' | 'done'
}

// Фильтр списка через query-параметры (с помощью ILIKE без чувствительности к регистру)
export type ProjectFilter = {
    name?: string,
    status?: 'todo' | 'in_progress' | 'done'
}

// Весь список проектов или список, отфильтрованный по подстроке name (ILIKE)
export async function listProjects(filter: ProjectFilter = {}): Promise<ProjectRowDb[]> {
    const { name, status } = filter;
    
    const { rows } = await pool.query<ProjectRowDb>(
        `SELECT * FROM projects 
        WHERE name ILIKE COALESCE($1, '%') OR status ILIKE COALESCE($2, '%') 
        ORDER BY id DESC`, 
        [name ? `%${name}%` : null, status ?? null]
    );
    return rows;
}

//  Создание проекта
export async function createProject(data: NewProjectInput): Promise<ProjectRowDb> {
    const { rows } = await pool.query<ProjectRowDb>(`
        INSERT INTO projects (name, description, status)
        VALUES ($1, COALESCE($2, ''), COALESCE($3, 'todo'))
        RETURNING id, name, description, status, created_at`,
        [data.name, data.description ?? null, data.status ?? null]
    )

    return rows[0]!;
}

// Получение проекта по id
export async function getProjectById(id: number): Promise<ProjectRowDb | null> {
    const result = await pool.query<ProjectRowDb>(
        `SELECT * FROM projects WHERE id = $1`,
        [id]
    );

    const row = result.rows[0]

    return row ?? null;
}

// Обновление проекта

export async function updateProject (id: number, data: UpdateProjectInput): Promise<ProjectRowDb | null> {
    const { rows } = await pool.query<ProjectRowDb>(
        `UPDATE projects
            SET name = $2,
                description= $3,
                status = $4
            WHERE id = $1
            RETURNING *`,
        [id, data.name, data.description, data.status]
    );

    return rows[0] ?? null;
}

export async function deleteProject (id: number): Promise<boolean> {
    const res = await pool.query(`DELETE FROM projects WHERE id = $1`, [id])
    return res.rowCount === 1;
}
