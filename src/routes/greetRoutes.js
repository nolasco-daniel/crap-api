import { Router } from "express";

import GreetController from "../controllers/greetController.js";

const greetRouter = Router();
const greet = new GreetController();

greetRouter.get('/', greet.greet.bind(greet))

export default greetRouter