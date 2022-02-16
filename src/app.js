import path from 'path';
import logger from 'morgan';
import express from 'express';
import cookieParser from 'cookie-parser';
import indexRouter from './routes/index';

const app = express();

app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use('/v1', indexRouter);
app.use('/fe', express.static(path.join(__dirname, '../frontend/public')));
app.use('/files', express.static(path.join(__dirname, '../Files')));
app.get('/', (req, res) => res.redirect('/fe'));

export default app;
