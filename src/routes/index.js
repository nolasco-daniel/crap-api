import { Router } from "express";

import greetRouter from "./greetRoutes.js";
import accountRouter from "./accountRoutes.js";
import progressRouter from "./progressRoutes.js";

const admin = Router()

// Only account routes need authentication
admin.use("/greet",greetRouter)
admin.use("/account", accountRouter)
admin.use("/progress", progressRouter)

export default admin