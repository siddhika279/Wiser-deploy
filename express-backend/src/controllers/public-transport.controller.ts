import type { Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma'; // NEW: Import Prisma

// Validator for public transport request
export const publicTransportRequestSchema = z.object({
  source: z.string().min(1, "Source is required"),
  destination: z.string().min(1, "Destination is required"),
  date: z.string().min(1, "Date is required"),
  time: z.string().min(1, "Time is required"),
});

// Google Directions API integration
export const getPublicTransportRoutes = async (req: Request, res: Response) => {
  const result = publicTransportRequestSchema.safeParse(req.body);
  
  if (!result.success) {
    return res.status(422).json({
      message: "Input validation failed",
      error: result.error.issues[0]?.message,
    });
  }

  const { source, destination, date, time } = result.data;

  try {
    // Google Directions API call with transit mode
    const apiKey = process.env.GOOGLE_MAPS_API_KEY;
    if (!apiKey) {
      return res.status(500).json({
        message: "Google Maps API key not configured",
      });
    }

    const url = `https://maps.googleapis.com/maps/api/directions/json?` +
      `origin=${encodeURIComponent(source)}&` +
      `destination=${encodeURIComponent(destination)}&` +
      `mode=transit&` +
      `transit_mode=bus|subway|train&` +
      `key=${apiKey}`;

    const response = await fetch(url);
    const data: any = await response.json(); // Type as any for Google API response

    if (data.status !== 'OK') {
      return res.status(400).json({
        message: "Unable to fetch routes",
        error: data.error_message || data.status,
      });
    }

    // Parse and structure the response
    const routes = data.routes.map((route: any) => {
      const leg = route.legs[0];
      const steps = leg.steps.map((step: any) => {
        const travelMode = step.travel_mode;
        let stepType: 'bus' | 'metro' | 'train' | 'walk' = 'walk';
        let line = '';

        if (travelMode === 'TRANSIT') {
          const transitDetails = step.transit_details;
          const vehicle = transitDetails.vehicle;
          
          if (vehicle.type === 'BUS') {
            stepType = 'bus';
            line = transitDetails.line.short_name || transitDetails.line.name;
          } else if (vehicle.type === 'SUBWAY') {
            stepType = 'metro';
            line = transitDetails.line.short_name || transitDetails.line.name;
          } else if (vehicle.type === 'TRAIN') {
            stepType = 'train';
            line = transitDetails.line.short_name || transitDetails.line.name;
          }
        }

        return {
          type: stepType,
          line: line,
          from: step.start_address,
          to: step.end_address,
          duration: step.duration?.text || '',
          distance: step.distance?.text || '',
        };
      });

      return {
        duration: leg.duration?.text || '',
        distance: leg.distance?.text || '',
        steps,
        // Extract distance in km for carbon calculation
        distanceKm: parseFloat(leg.distance?.text.replace(/[^0-9.]/g, '')) || 0,
      };
    });

    return res.status(200).json({ routes });

  } catch (error) {
    console.error("Error fetching public transport routes:", error);
    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

// Carbon tracking endpoint
export const saveCarbonSavings = async (req: Request, res: Response) => {
  const userId = req.userId;
  
  if (!userId) {
    return res.status(401).json({
      message: "Authentication required",
    });
  }

  const { distance } = req.body;

  if (typeof distance !== 'number' || distance <= 0) {
    return res.status(400).json({
      message: "Valid distance (in km) is required",
    });
  }

  try {
    // Calculate carbon saved: 5 units per km
    const carbonSaved = distance * 5;

    // Update user's carbon saved in database
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        carbonSaved: {
          increment: carbonSaved,
        },
      },
      select: {
        carbonSaved: true,
      },
    });

    return res.status(200).json({
      message: "Carbon savings recorded",
      carbonSaved,
      totalCarbonSaved: updatedUser.carbonSaved || 0,
    });

  } catch (error) {
    console.error("Error saving carbon savings:", error);
    return res.status(500).json({
      message: "Internal server error",
    });
  }
};
