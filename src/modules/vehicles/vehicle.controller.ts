import type { Request, Response } from "express";
import pool from "../../config/db.js";

// to add vechicles
export const addVehicle = async (req: Request, res: Response) => {
  try {
    const userId = req.user!.id;
    const { registration_number, model, year, brand, vehicle_type } = req.body;

    if (!brand || !model || !year || !registration_number) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const type = vehicle_type || 'car';

    const result = await pool.query(
      `INSERT INTO vehicles 
       (user_id, brand, model, year, registration_number, vehicle_type)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [userId, brand, model, year, registration_number, type]
    );

    return res.status(201).json({
      message: "Vehicle added successfully",
      vehicle: result.rows[0],
    });
  } catch (error: any) {
    if (error.code === "23505") {
      return res.status(409).json({
        message: "Vehicle already exists",
      });
    }
    console.error(error);
    return res.status(500).json({ message: "Server error" });
  }
};

// get the list of vechicles for a user
export const getMyVehicles = async (req: Request, res: Response) => {
  try {
    const userId = req.user!.id;

    const result = await pool.query(
      `SELECT id, brand, model, year, registration_number, vehicle_type, created_at
       FROM vehicles
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [userId]
    );
    return res.status(200).json({
      vehicles: result.rows,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Server error" });
  }
};

// update veichle information
export const updateVehicle = async (req: Request, res: Response) => {
  try {
    const userId = req.user!.id;
    const vehicleId = req.params.id;
    const { brand, model, year, vehicle_type } = req.body;

    const vehicleResult = await pool.query(
      `SELECT * FROM vehicles WHERE id = $1`,
      [vehicleId]
    );

    if (vehicleResult.rows.length === 0) {
      return res.status(404).json({ message: "Vehicle not found" });
    }

    const vehicle = vehicleResult.rows[0];

    if (vehicle.user_id !== userId) {
      return res.status(403).json({ message: "Access denied" });
    }

    const updatedBrand = brand ?? vehicle.brand;
    const updatedModel = model ?? vehicle.model;
    const updatedYear = year ?? vehicle.year;
    const updatedType = vehicle_type ?? vehicle.vehicle_type;

    const updated = await pool.query(
      `UPDATE vehicles
       SET brand = $1, model = $2, year = $3, vehicle_type = $4
       WHERE id = $5
       RETURNING *`,
      [updatedBrand, updatedModel, updatedYear, updatedType, vehicleId]
    );

    return res.json({
      message: "Vehicle updated successfully",
      vehicle: updated.rows[0],
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Server error" });
  }
};


// delete veichle
export const deleteVehicle = async (req: Request, res: Response) => {
  try {
    const userId = req.user!.id;
    const vehicleId = req.params.id;

    const vehicleResult = await pool.query(
      `SELECT user_id FROM vehicles WHERE id = $1`,
      [vehicleId]
    );

    if (vehicleResult.rows.length === 0) {
      return res.status(404).json({ message: "Vehicle not found" });
    }

    if (vehicleResult.rows[0].user_id !== userId) {
      return res.status(403).json({ message: "Access denied" });
    }

    await pool.query(`DELETE FROM vehicles WHERE id = $1`, [vehicleId]);
    return res.json({ message: "Vehicle deleted successfully" });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Server error" });
  }
};
