import express, { type Request, type Response } from 'express';
import userRoutes from './src/routes/user.routes'
import rideRoutes from './src/routes/ride.routes';
import publicTransportRoutes from './src/routes/public-transport.routes';

const serverCheck = (req: Request, res: Response) => {
  res.status(200).json({ message: 'Server is running!' });
};

const app = express();

// Request logging middleware
app.use((req, res, next) => {
  console.log(`🔥 ${req.method} ${req.path} - ${new Date().toISOString()}`);
  if (req.body && Object.keys(req.body).length > 0) {
    console.log('Body:', JSON.stringify(req.body, null, 2));
  }
  next();
});

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/api/', serverCheck);

app.use('/api/users', userRoutes);
app.use('/api/rides', rideRoutes);
app.use('/api/public-transport', publicTransportRoutes); // NEW: Public transport routes

export default app;