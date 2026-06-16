import express, { Request, Response } from 'express';
import cors from 'cors';
import { 
    listProjects,
    getProjectById,
    createProject,
    updateProject,
    deleteProject,
    ProjectFilter,
    NewProjectInput,
    UpdateProjectInput
} from './repositories/projects.repository.js';
import {
    listTasks,
    createTask,
    getTaskById,
    updateTask,
    deleteTask,
    NewTaskInput,
    UpdateTaskIntput
} from './repositories/tasks.repository.js'
import { getProjectWithTasksJoin } from './repositories/project-with-tasks.repository.js';


const app = express();
const port = Number(process.env.PORT) || 3000;

const HTTP = {
    OK: 200,
    CREATED: 201,
    NO_CONTENT: 204,
    BAD_REQUEST: 400,
    NOT_FOUND: 404,
} as const;

app.use(express.json());
app.use(cors());

// Ping
app.get('/', (_req: Request, res: Response) => {
    res.status(HTTP.OK).json( {message: 'Project API is up'} )
})

// ROUTES FOR PROJECTS

// GET /projects?name=...&status=...
app.get('/projects', async (req: Request, res: Response) => {
    const { name, status } = req.query as ProjectFilter
    const correctStasuses = ['todo', 'in_progress', 'done']
    if (status && !correctStasuses.includes(status)) {
        res.status(HTTP.BAD_REQUEST).json({ error: "Invalid status" })
        return;
    }
    const rows = await listProjects({ name, status })
    res.status(HTTP.OK).json(rows)
})

// GET /project/:id
app.get('/projects/:id', async (req: Request, res: Response) => {
    const idNum = Number(req.params.id)
    if (!Number.isFinite(idNum) || idNum < 0) {
        res.status(HTTP.BAD_REQUEST).json({ error: "Invalid project ID" })
        return;
    }

    const row = await getProjectById(idNum)
    if(!row) {
        res.sendStatus(HTTP.NOT_FOUND)
        return;
    }

    res.status(HTTP.OK).json(row)
})

// POST /projects
app.post('/projects', async (req: Request, res: Response) => {
    const { name, description, status } = req.body as NewProjectInput;

    if (!name) {
        res.status(HTTP.BAD_REQUEST).json({ message: 'Name is required' })
        return;
    }

    const created = await createProject({ name, description, status })
    res.status(HTTP.CREATED).json(created)
})

// PUT /projects/:id
app.put('/projects/:id', async (req: Request, res: Response) => {
    const idNum = Number(req.params.id)
    if(!Number.isFinite(idNum) || idNum < 0) {
        res.status(HTTP.BAD_REQUEST).json({ error: 'Invalid project id' })
        return;
    }

    const { name, description, status } = req.body as UpdateProjectInput

    if (!name || !description || !status) {
        res.status(HTTP.BAD_REQUEST).json({ error: 'name, description, status are required' })
        return;
    }

    const updated = await updateProject(idNum, { name: name.trim(), description, status })
    if (!updated) {
        res.sendStatus(HTTP.NOT_FOUND)
        return;
    }
    
    res.status(HTTP.OK).json(updated) // (можно также 204 No Content)
})

// DELETE /projects/:id
app.delete('/projects/:id', async (req: Request, res: Response) => {
    const idNum = Number(req.params.id)

    if(!isFinite(idNum) || idNum < 0) {
        res.status(HTTP.BAD_REQUEST).json({ error: 'Invalid project id' })
        return;
    }

    const ok = await deleteProject(idNum)
    if (!ok) {
        res.sendStatus(HTTP.NOT_FOUND)
        return;
    }
    res.sendStatus(HTTP.NO_CONTENT)
})

// ROUTES FOR TASKS

// Get list of tasks

app.get('/projects/:projectId/tasks', async (req: Request, res: Response) => {
    // Check projectId
    const projectId = Number(req.params.projectId)
    if(!Number.isFinite(projectId) || projectId < 0) {
        res.status(HTTP.BAD_REQUEST).json({ error: 'Invalid project id' })
        return;
    }
    const projectById = await getProjectById(projectId)
    if (!projectById) {
        res.sendStatus(HTTP.NOT_FOUND)
        return;
    }
    const tasks = await listTasks(projectId)
    res.status(HTTP.OK).json(tasks)
})

// Get task by id

app.get('/projects/:projectId/tasks/:id', async (req: Request, res: Response) => {
    // Check projectId
    const projectId = Number(req.params.projectId)
    if(!Number.isFinite(projectId) || projectId < 0) {
        res.status(HTTP.BAD_REQUEST).json({ error: 'Invalid project id' })
        return;
    }
    const projectById = await getProjectById(projectId)
    if (!projectById) {
        res.sendStatus(HTTP.NOT_FOUND)
        return;
    }

    // Check taskId
    const taskId = Number(req.params.id)
    if(!Number.isFinite(taskId) || taskId < 0) {
        res.status(HTTP.BAD_REQUEST).json({ error: 'Invalid task id' })
        return;
    }
    const task = await getTaskById(taskId, projectId)
    if (!task) {
        res.sendStatus(HTTP.NOT_FOUND)
        return;
    }
    res.status(HTTP.OK).json(task)
})

// POST /tasks

app.post('/projects/:projectId/tasks', async (req: Request, res: Response) => {
    // Check projectId
    const projectId = Number(req.params.projectId)
    if(!Number.isFinite(projectId) || projectId < 0) {
        res.status(HTTP.BAD_REQUEST).json({ error: 'Invalid project id' })
        return;
    }
    const projectById = await getProjectById(projectId)
    if (!projectById) {
        res.sendStatus(HTTP.NOT_FOUND)
        return;
    }

    const { title, is_done } = req.body as {title: string, is_done: boolean}
    if (!title) {
        res.status(HTTP.BAD_REQUEST).json({ message: 'Title is required' })
        return;
    }
    const newTaskObj = { project_id: projectId, title, is_done } as NewTaskInput

    const newTaskCreated = await createTask(newTaskObj)
    res.status(HTTP.CREATED).json(newTaskCreated)
})

// PUT /task

app.put('/tasks/:id', async (req: Request, res: Response) => {
    const { title, is_done } = req.body as UpdateTaskIntput
    const taskId = Number(req.params.id)
    if(!Number.isFinite(taskId) || taskId < 0) {
        res.status(HTTP.BAD_REQUEST).json({ error: 'Invalid task id' })
        return;
    }

    if(!title || !is_done) {
        res.status(HTTP.BAD_REQUEST).json({ error: 'title and is_done are required' })
        return;
    }

    const updatedTask = await updateTask(taskId, { title, is_done })
    if (!updatedTask){
        res.sendStatus(HTTP.NOT_FOUND)
        return;
    }
    res.status(HTTP.OK).json(updatedTask)
})

// DELETE /TASK

app.delete('/tasks/:id', async (req: Request, res: Response) => {
    const taskId = Number(req.params.id)
    if(!Number.isFinite(taskId) || taskId < 0) {
        res.status(HTTP.BAD_REQUEST).json({ error: 'Invalid task id' })
        return;
    }

    const ok = await deleteTask(taskId)
    if (!ok) {
        res.sendStatus(HTTP.NOT_FOUND)
        return;
    }
    res.sendStatus(HTTP.NO_CONTENT)
})

// Projects with its tasks

app.get('/projects/:id/with-tasks', async (req: Request, res: Response) => {
    const idNum = Number(req.params.id)
    if (!Number.isFinite(idNum) || idNum < 0) {
        res.status(HTTP.BAD_REQUEST).json({ error: "Invalid project ID" })
        return;
    }

    const projectsWithTasks = await getProjectWithTasksJoin(idNum)

    if (!projectsWithTasks) {
        res.sendStatus(HTTP.NOT_FOUND)
        return;
    }

    res.status(HTTP.OK).json(projectsWithTasks)
})


app.listen(port, () => {
    console.log(`Server is running on http://localhost:${port}`);
})
