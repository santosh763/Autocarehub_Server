import express from 'express';
import authRoutes from "./modules/auth/auth.routes.js"
import vehicleRoutes from "./modules/vehicles/vehicle.routes.js";
import bookingRoutes from "./modules/bookings/booking.routes.js";
import paymentRoutes from "./modules/payments/payments.routes.js";
import cors from 'cors';

const app = express() ;

// Enable CORS
app.use(cors({
  origin: 'http://localhost:3000',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  credentials: true, 
}));

app.use(express.json());

app.get ('/health',(req,res)=>{
    res.send('Server is healthy');
});

app.use('/auth',authRoutes);

app.use("/vehicles", vehicleRoutes);
app.use("/bookings", bookingRoutes);
app.use("/payments", paymentRoutes);



export default app;