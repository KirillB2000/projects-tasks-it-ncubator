import { pool } from "../db.js";
import { ProjectRowDb } from "./projects.repository.js";
import { TaskRowDb } from "./tasks.repository.js";

export type ProjectWithTasks = {
    project: ProjectRowDb;
    tasks: TaskRowDb[];
}

export type JoinedRow = ProjectRowDb & {
    t_id: number | null;
    t_project_id: number | null;
    t_title: string | null;
    t_is_done: boolean | null;
    t_created_at: Date | null;
}


export async function getProjectWithTasksJoin (projectId: number):  Promise<ProjectWithTasks | null> {
    const { rows } = await pool.query<JoinedRow>(
        `SELECT p.*, t.id AS "t_id", t.project_id  AS "t_project_id", t.title AS "t_title", t.is_done AS "t_is_done", t.created_at AS "t_created_at"
         FROM projects p
         LEFT JOIN tasks t
         ON p.id = t.project_id
         WHERE p.id = $1
         ORDER BY t.id DESC`,
         [projectId]
    );

    if (rows.length === 0) {
        return null
    }

    const project: ProjectRowDb = {
        id: rows[0]!.id,
        name: rows[0]!.name,
        description: rows[0]!.description,
        status: rows[0]!.status,
        created_at: rows[0]!.created_at
    }

    const tasks: TaskRowDb[] = rows
        .filter(row => row.t_id !== null)
        .map(row => ({
            id: row.t_id!,
            project_id: row.t_project_id!,
            title: row.t_title!,
            is_done: row.t_is_done!,
            created_at: row.t_created_at!
        }))

    return { project, tasks };
}
