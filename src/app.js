import express from 'express';
import cors from 'cors';
import 'dotenv/config.js';


import admin from './routes/index.js';
import supabase from './services/supabase.js';

const app = express();
const port = process.env.PORT || 5000;

app.use('/admin', cors(), admin);
app.use(express.json());


app.listen(port, () => {
  console.log(`Administration Server running on port ${port} 🎉🫶`);
});
