import { Router } from "express";

import { greetAdmin } from "../controllers/greetController.js";

const greetRouter = Router();

greetRouter.get('/', greetAdmin)

export default greetRouter