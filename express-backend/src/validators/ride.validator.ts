import { z } from 'zod';
import { id } from 'zod/locales';

export const registerRideSchema = z.object({
    sourceName:     z.string("Invalid Source Name!"),
    sourceLat:      z.number().min(-90, `Invalid source coordinates!`).max(90, `Invalid source coordinates!`),
    sourceLng:      z.number().min(-180, `Invalid source coordinates!`).max(180, `Invalid source coordinates!`),
    destName:       z.string("Invalid Destination Name!"),
    destLat:        z.number().min(-90, `Invalid destination coordinates!`).max(90, `Invalid destination coordinates!`),
    destLng:        z.number().min(-180, `Invalid destination coordinates!`).max(180, `Invalid destination coordinates!`),
    departureTime:  z.string()
                        .transform((str) => new Date(str))
                        .refine((date) => !isNaN(date.getTime()), {message: `Invalid Date Time Format!`})
                        .refine((date) => date.getTime() >= Date.now(), {message: `Can't create ride in the past!`}),
    price:          z.number()
                        .positive({message: `price should be more than zero!`}),
    totalSeats:     z.number()
                        .min(1, {message: `Should be at least 1 total seats!`})
                        .max(3, {message: `Seats should not be more that 3!`})
});

export const getRidesQuerySchema = z.object({
    sourceLat:      z.coerce.number().min(-90, `Invalid source coordinates!`).max(90, `Invalid source coordinates!`).optional(),
    sourceLng:      z.coerce.number().min(-180, `Invalid source coordinates!`).max(180, `Invalid source coordinates!`).optional(),
    destLat:        z.coerce.number().min(-90, `Invalid destination coordinates!`).max(90, `Invalid destination coordinates!`).optional(),
    destLng:        z.coerce.number().min(-180, `Invalid destination coordinates!`).max(180, `Invalid destination coordinates!`).optional(),
});

export const joinRideSchema = z.object({
    id:       z.coerce.number(`Invalid Ride Id entered !`).positive(`Input Ride Id is wrong`),
    pickupLat:       z.coerce.number().min(-90, `Invalid source coordinates!`).max(90, `Invalid source coordinates!`).optional(),
    pickupLng:       z.coerce.number().min(-180, `Invalid source coordinates!`).max(180, `Invalid source coordinates!`).optional(),
});

export const updateRideSchema = z.object({
    id: z.coerce.number(`Invalid ride passenger id!`).positive(`Invalid ride passenger id!`),
    status: z.enum(['ACCEPTED', 'REJECTED']).refine((val) => true, {
                        message: 'Status can only be either ACCEPTED or REJECTED!'
                    }),
});

export const cancelRideSchema = z.object({
    id: z.coerce.number(`Invalid ride passenger id!`).positive(`Invalid ride passenger id!`),
    reason: z.string("Invalid Reason Mentioned!").optional(),
});

export const deleteRideSchema = z.object({
    id: z.coerce.number(`Invalid ride passenger id!`).positive(`Invalid ride passenger id!`),
    reason: z.string("Invalid Reason Mentioned!").optional,
});

export const completeRideSchema = z.object({
    id: z.coerce.number(`Invalid ride passenger id!`).positive(`Invalid ride passenger id!`),
    //future location and otp vagera
});