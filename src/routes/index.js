import { Router } from "express";

import greetRouter from "./greetRoutes.js";

const admin = Router()

admin.use("/greet",greetRouter)

export default admin