import type { Request, Response } from 'express';
import { updateRideSchema, getRidesQuerySchema, joinRideSchema, registerRideSchema, cancelRideSchema, deleteRideSchema, completeRideSchema } from '../validators/ride.validator';
import { prisma } from '../config/prisma';
// import { dmmfToRuntimeDataModel } from '@prisma/client/runtime/client';


export const createRide = async (req: Request, res: Response) => {
    console.log("🚗 CREATE RIDE HIT:", req.body);
    const userId = req.userId;
    
    if (!userId) {
        console.log("❌ No user ID in request");
        return res.status(401).json({ message: "Authentication required" });
    }
    
    const result = registerRideSchema.safeParse(req.body);

    if(!result.success) {
        console.log("❌ Ride validation failed:", result.error.issues);
        return res.status(422).json({
            message: `Input Validation Failed!`,
            error: result.error.issues[0]?.message
        });
    }
    
    const { sourceName, sourceLat, sourceLng, destName, destLat, destLng, departureTime, price, totalSeats} = result.data;
    console.log("✅ Ride validation passed for user:", userId);

    try{
        console.log("🔍 Checking for existing ride...");
        const rideAlreadyExists = await prisma.ride.findFirst({
            where: {
                driverId: userId,
                sourceLat: sourceLat,
                sourceLng: sourceLng,
                destLat: destLat,
                destLng: destLng,
                departureTime: departureTime,
            }
        });

        if(rideAlreadyExists) {
            console.log("⚠️ Ride already exists for user:", userId);
            return res.status(409).json({
                message: `Ride already exists!`,
            });
        }
        
        console.log("💾 Creating new ride...");
        const newRide = await prisma.ride.create({
            data: {
                sourceName: sourceName,
                sourceLat: sourceLat,
                sourceLng:sourceLng,
                destName: destName,
                destLat: destLat,
                destLng: destLng,
                departureTime: departureTime,
                price: price,
                totalSeats: totalSeats,
                seatsRemaining: totalSeats,
                driverId: userId!,
            },
            select: {
                id: true, // FIXED: Add id field to select
                sourceName: true,
                sourceLat: true,
                sourceLng: true,
                destName: true,
                destLat: true,
                destLng: true,
                departureTime: true,
                price: true,
                totalSeats: true,
                seatsRemaining: true,
                status: true,
            }
        });

        console.log("✅ Ride created successfully:", newRide.id);
        return res.status(201).json(newRide);

    } catch(error) {
        console.error("❌ Error creating ride:", error);
        return res.status(500).json({
            message: `Unable to create ride at the moment, please try again later!`
        });
    }
}

export const getGuestRideCount = async (req: Request, res: Response) => {
    const coordinates = req.query;
    const result = getRidesQuerySchema.safeParse(coordinates);

    if(!result.success) {
        return res.status(422).json({
            message: `Input Validation Failed!`
        });
    }

    const RANGE: number = 0.0135;

    type RideWhereInput = NonNullable<Parameters<
      typeof prisma.ride.count
    >[0]>['where'];

    const baseFilters = () : RideWhereInput => ({
        departureTime: { gte: new Date() },
        seatsRemaining: { gt: 0 },
        status: "OPEN"
    });
    
    const geoFilter = (
        latField: string,
        lngField: string,
        lat: number,
        lng: number,
        range: number,
    ): RideWhereInput[] => [
        { [latField] : { gte: lat - range } },
        { [latField] : { lte: lat + range } },
        { [lngField] : { gte: lng - range } },
        { [lngField] : { lte: lng + range } },
    ] as RideWhereInput[];

    const and: RideWhereInput[] = [baseFilters()];

    if(result.data.sourceLat && result.data.sourceLng) {
        and.push(
            ...geoFilter(
                "sourceLat",
                "sourceLng",
                result.data.sourceLat,
                result.data.sourceLng,
                RANGE
            )
        );
    }
    
    if(result.data.destLat && result.data.destLng) {
        and.push(
            ...geoFilter(
                "destLat",
                "destLng",
                result.data.destLat,
                result.data.destLng,
                RANGE
            )
        );
    }

    try {
        const count = await prisma.ride.count({
            where: { AND: and as RideWhereInput },
        });

        return res.status(200).json({
            count,
        });
    } catch (error) {
        console.error("Error getting guest ride count : ", error);
        return res.status(500).json({
            message: `Internal Server Error !`,
        });
    }
}

export const getAvailableRides = async (req: Request, res: Response) => {
    const coordinates = req.query;
    const result = getRidesQuerySchema.safeParse(coordinates);

    if(!result.success) {
        return res.status(422).json({
            message: `Input Validation Failed!`
        });
    }

    /*
    sourcLat sourceLng destLat destLng
    departureTIme
    seatsRemaining
    status
    */

    const RANGE: number = 0.0135;
    // let Rides;

    // if(result.data.sourceLat && result.data.sourceLng) {

    //     const srcLat = result.data.sourceLat;
    //     const srcLng = result.data.sourceLng;

    //     const minSrcLat = srcLat - RANGE;
    //     const maxSrcLat = srcLat + RANGE;
    //     const minSrcLng = srcLng - RANGE;
    //     const maxSrcLng = srcLng + RANGE;

    //     if(result.data.destLat && result.data.destLng) {
    //         const destLat = result.data.destLat;
    //         const destLng = result.data.destLng;

    //         //query for both src and dest
    //         const minDestLat = destLat - RANGE;
    //         const maxDestLat = destLat + RANGE;
    //         const minDestLng = destLng - RANGE;
    //         const maxDestLng = destLng + RANGE;

    //         Rides = await prisma.ride.findMany({
    //             where:{
    //                 AND : [
    //                     { sourceLat : {gte : minSrcLat } },
    //                     { sourceLat : {lte : maxSrcLat } },
    //                     { sourceLng : {gte : minSrcLng } },
    //                     { sourceLng : {lte : maxSrcLng } },
    //                     { destLat : {gte : minDestLat } },
    //                     { destLat : {lte : maxDestLat } },
    //                     { destLng : {gte : minDestLng } },
    //                     { destLng : {lte : maxDestLng } },
    //                     { departureTime: {gte : new Date()} },
    //                     { seatsRemaining: {gte : 0} },
    //                     { status: "OPEN" }
    //                 ]
    //             }
    //         });
    //     }

    //     // query for only src (to all dest)

    //     Rides = await prisma.ride.findMany({
    //             where:{
    //                 AND : [
    //                     { sourceLat : {gte : minSrcLat } },
    //                     { sourceLat : {lte : maxSrcLat } },
    //                     { sourceLng : {gte : minSrcLng } },
    //                     { sourceLng : {lte : maxSrcLng } },
    //                     { departureTime: {gte : new Date()} },
    //                     { seatsRemaining: {gte : 0} },
    //                     { status: "OPEN" }
    //                 ]
    //             }
    //         });

    // } else if(result.data.destLat && result.data.destLng) {
    //     const destLat = result.data.destLat;
    //     const destLng = result.data.destLng;

    //     const minDestLat = destLat - RANGE;
    //     const maxDestLat = destLat + RANGE;
    //     const minDestLng = destLng - RANGE;
    //     const maxDestLng = destLng + RANGE;

    //     // query for only dest (from all src)

    //     Rides = await prisma.ride.findMany({
    //             where:{
    //                 AND : [
    //                     { destLat : {gte : minDestLat } },
    //                     { destLat : {lte : maxDestLat } },
    //                     { destLng : {gte : minDestLng } },
    //                     { destLng : {lte : maxDestLng } },
    //                     { departureTime: {gte : new Date()} },
    //                     { seatsRemaining: {gte : 0} },
    //                     { status: "OPEN" }
    //                 ]
    //             }
    //         });

    // } else {
    //     //qery for all the rides available regardless of the source and dest
        
    //     Rides = await prisma.ride.findMany({
    //             where:{
    //                 AND : [
    //                     { departureTime: {gte : new Date()} },
    //                     { seatsRemaining: {gte : 0} },
    //                     { status: "OPEN" }
    //                 ]
    //             }
    //         });

        
    // }


    /*trying out a better way to write the above code as a senior engineer*/


    type RideWhereInput = NonNullable<Parameters<
      typeof prisma.ride.findMany
    >[0]>['where'];

    const baseFilters = () : RideWhereInput => ({
        departureTime: { gte: new Date() },
        seatsRemaining: { gt: 0 },
        status: "OPEN"
    });
    
    const geoFilter = (
        latField: string,
        lngField: string,
        lat: number,
        lng: number,
        range: number,
    ): RideWhereInput[] => [
        { [latField] : { gte: lat - range } },
        { [latField] : { lte: lat + range } },
        { [lngField] : { gte: lng - range } },
        { [lngField] : { lte: lng + range } },
    ] as RideWhereInput[];

    const and: RideWhereInput[] = [baseFilters()];

    if(result.data.sourceLat && result.data.sourceLng) {
        and.push(
            ...geoFilter(
                "sourceLat",
                "sourceLng",
                result.data.sourceLat,
                result.data.sourceLng,
                RANGE
            )
        );
    }
    
    if(result.data.destLat && result.data.destLng) {
        and.push(
            ...geoFilter(
                "destLat",
                "destLng",
                result.data.destLat,
                result.data.destLng,
                RANGE
            )
        );
    }

    try {const rides = await prisma.ride.findMany({
        where: { AND: and as RideWhereInput },
        include : {
            driver : {
                select : {
                    name : true,
                    email : true,
                }
            }
        },
        orderBy : {
            departureTime : 'desc'
        }
    });

    res.status(200).json({
        availableRides: rides,
    });

}
    catch (error) {
        console.error("Error getting available rides : ", error);
        return res.status(500).json({
            message: `Internal Server Error !`,
        });``
    }

}


export const requestRide = async (req: Request, res: Response) => {
    const rideAndPickup = req.body;
    const result = joinRideSchema.safeParse(rideAndPickup);
    // const rideId = result.data?.id;

    if(!result.success) {
        return res.status(422).json({
            message : `Input Validation Failed!`,
        });
    }

    // try {
    //     const rideToJoin = await prisma.ride.findUnique({
    //         where : {
    //             id : result.data?.id,
    //         },
    //         include : {
    //             ridePassengers : {
    //                 where : { passenger_id : req.userId }
    //             }
    //         }
    //     });

    //     if(!rideToJoin) {
    //         return res.status(404).json({
    //             message : `Ride you are trying to join Does not Exist!`
    //         });
    //     }

    //     if(rideToJoin?.driverId === req.userId) {
    //         return res.status(422).json({
    //             message : `You are trying to book your own ride!`
    //         });
    //     }

    //     if(rideToJoin?.ridePassengers.length && rideToJoin?.ridePassengers.length > 0) {
    //         return res.status(422).json({
    //             message : `You are already a passenger for this ride!`,
    //         });
    //     }

    //     if(!rideToJoin?.seatsRemaining || rideToJoin.seatsRemaining <= 0) {
    //         return res.status(409).json({
    //             message : `There are no seats remaining in the ride!`
    //         });
    //     }

    //     const joinedRide = await prisma.ridePassenger.create({
    //         data: {
    //             ride: {
    //                 connect: { id: result.data?.id! },
    //             },
    //             passenger: {
    //                 connect: { id: req.userId! },
    //             },
    //             status: "REQUESTED",
    //         },
    //     });

    //     return res.status(200).json({
    //         joinedRide : joinedRide,
    //         message : `Requested to join ride!`,
    //     });

    // } catch (error) {
    //     return res.status(500).json({
    //         message: `Internal server error, Unable To Join Ride, Please try again later!`
    //     });
    // }


    try {
        const requestedRide = await prisma.$transaction(async (tx) => {
            const updatedRide = await tx.ride.updateMany({
                where: {
                    id: result.data.id,
                    driverId: { not: req.userId },
                    seatsRemaining: { gt: 0 },
                    ridePassengers: {
                        none: { passenger_id: req.userId }
                    },
                },
                data: {
                    seatsRemaining: { decrement: 1 },
                }
            });

            if(updatedRide.count === 0) throw new Error("RIDE_INVALID_OR_FULL");

            return await tx.ridePassenger.create({
                data: {
                    ride_id: result.data?.id!,
                    passenger_id: req.userId!,
                    status: 'REQUESTED'
                }
            });
        });

        return res.status(200).json({
            requestedRide,
            message: `Requested to join ride!`
        });

    } catch (error) {
        return res.status(500).json({
            message: `Internal server error, Unable To Join Ride, Please try again later!`
        });
    }

}

export const getIncomingRequests = async (req: Request, res: Response) => {
    const userId = req.userId;
    try {

        const rideRequests = await prisma.ride.findMany({
            where: {
                driverId: userId,
                departureTime: { gt: new Date() },
                ridePassengers: {
                    some: {
                        status: "REQUESTED",
                    },
                },
            },
            include: {
                ridePassengers: {
                    where: {
                        status: "REQUESTED",
                    },
                    include: {
                        passenger: {
                            select: {
                                id: true,
                                name: true,
                                phone: true,
                                points: true
                            },
                        },
                    },
                },
            },
            orderBy: {
                departureTime: "asc",
            }
        });

        if(rideRequests.length == 0) {
            return res.status(200).json({
                message: `No requests found.`
            });
        }

        return res.status(200).json({
            rideRequests,
        });

    } catch (error) {
        return res.status(500).json({
            message: `Internal server error, Unable to Show rides, Please try again later!`,
        });
    }
}



export const  updateRide = async (req: Request, res: Response) => {
    const rawBody = req.body;
    const result = updateRideSchema.safeParse(rawBody);

    if(!result.success) {
        return res.status(422).json({
            message: `Input validation failed!`,
        });
    }

    try {

        const recordToUpdate = await prisma.ridePassenger.findUnique({
            where: {
                id: result.data.id,
            },
            include: {
                ride: true,
            }
        });

        if(!recordToUpdate) {
            return res.status(404).json({
                message: `No request found with given id!`,
            });
        }

        if(recordToUpdate.ride.driverId !== req.userId) {
            return res.status(403).json({
                message: `The ride you are trying to accept is not yours!`,
            });
        }

        if(recordToUpdate.status === 'ACCEPTED' || recordToUpdate.status === 'REJECTED') {
            return res.status(409).json({
                message: `The request was already accepted or rejected!`,
            });
        }

        if(recordToUpdate.status === 'CANCELLED') {
            return res.status(409).json({
                message:`The request was cancelled previously!`,
            });
        }

        if(result.data.status === 'REJECTED') {

            const updatedRidePassenger = await prisma.ridePassenger.update({
                where: {
                    id: result.data.id,
                },
                data: {
                    status: result.data.status,
                },
            });

            return res.status(200).json({
                ridePassenger: updatedRidePassenger,
                message: `Ride rejected!`,
            });
        }

        if(recordToUpdate.ride.seatsRemaining <= 0) {
            return res.status(409).json({
                message: `There are no seats remaining in your ride!`,
            });
        }

        const transactionResult = await prisma.$transaction(async (tx) => {

            const updatedRidePassenger = await tx.ridePassenger.update({
                where: {
                    id: result.data.id,
                },
                data: {
                    status: result.data.status,
                },
            });

            const updatedRide = await tx.ride.update({
                where: {
                    id: updatedRidePassenger.ride_id,
                },
                data: {
                    seatsRemaining: { decrement: 1 },
                },
            });

            return { updatedRide, updatedRidePassenger };

        });

        return res.status(200).json({
            ride: transactionResult.updatedRide,
            ridePassenger: transactionResult.updatedRidePassenger,
            message: `Ride accepted!`,
        });

    } catch (error) {
        console.error("Error updating ride : ", error);
        return res.status(500).json({
            message: `Internal server error, cannot update your ride status for now, please try again later!`,
        });
    }

}

export const getMyBookings = async (req: Request, res: Response) => {
    const userId = req.userId;

    // const userRides = await prisma.ride.findMany({
    //     where: {
    //         ridePassengers: {
    //             some: {
    //                 passenger_id: userId,
    //             },
    //         },
    //     },
    //     include: {
    //         ridePassengers: {
    //             where: {
    //                 passenger_id: userId,
    //             },
    //             select: {
    //                 status: true,
    //             }
    //         },
    //         driver: {
    //             select: {
    //                 id: true,
    //                 name: true,
    //                 phone: true,
    //             },
    //         },
    //     },
    //     orderBy: {
    //         departureTime: "desc",
    //     },
    // });

    try {
        const bookings = await prisma.ridePassenger.findMany({
            where: {
                passenger_id: userId
            },
            include: {
                ride: {
                    include: {
                        driver: {
                            select: {
                                name: true,
                                phone: true,
                                // ratings: true
                            }
                        }
                    }
                }
            },
            orderBy: {
                createdAt: 'desc' // latest booked first
            },
        });

        return res.status(200).json({bookings});

    } catch(err) {

        console.error(`Error while fetching user bookings !`);
        return res.status(500).json({
            messaage: `Internal Server Error, unable to process request, please try again later!`,
        });

    }

}


export const cancelBooking = async (req: Request, res: Response) => {
    const rawCancelBody = req.body;
    const result = cancelRideSchema.safeParse(rawCancelBody);

    if(!result.success) {
        return res.status(422).json({
            message: `Input validation failed!`,
        });
    }

    try {

        const ridePassengerToCancel = await prisma.ridePassenger.findUnique({

            where: {
                id: result.data?.id,
            },
            include: {
                ride: true,
            },

        });

        if(!ridePassengerToCancel) {
            return res.status(404).json({
                message: `The ride you are trying to cancel was either not booked by you or does not exists!`,
            });
        }

        if(ridePassengerToCancel.passenger_id !== req.userId) {
            return res.status(409).json({
                message: `You are not the passenger of the ride that you are trying to cancel!`,
            });
        }

        if(ridePassengerToCancel.ride.departureTime <= new Date()) {
            return res.status(409).json({
                message: `The booking you are trying to cancel was in the past!`,
            });
        }

        if(ridePassengerToCancel.status === 'CANCELLED') {
            return res.status(200).json({
                ridePassengerToCancel,
                message: `The ride was already in cancelled state!`,
            });
        }

        if(ridePassengerToCancel.status === 'REJECTED' || ridePassengerToCancel.status === 'REQUESTED') {

            const cancelledRide = await prisma.ridePassenger.update({
                where: {
                    id: ridePassengerToCancel.id,
                },
                data: {
                    status: 'CANCELLED',
                },
                include: {
                    ride: true,
                }
            });

            return res.status(200).json({
                cancelledRide,
                message: `Booking cancelled successfully!`,
            });

        }

        const transactionCancelRide = await prisma.$transaction(async (tx) => {

            const cancelledRidePassenger = await tx.ridePassenger.update({
                where: {
                    id: result.data.id,
                },
                data: {
                    status: 'CANCELLED',
                },
                include: {
                    ride: true,
                },
            });

            const newRideSeatsRemaining = await tx.ride.update({
                where: {
                    id: ridePassengerToCancel.ride_id,
                },
                data: {
                    seatsRemaining: { increment: 1 },
                },
            });

            return { cancelledRidePassenger, newRideSeatsRemaining };

        });

        return res.status(200).json({
            ridePassenger: transactionCancelRide.cancelledRidePassenger,
            ride: transactionCancelRide.newRideSeatsRemaining,
            message: `Booking cancelled successfully!`,
        });

    } catch (error) {
        return res.status(500).json({
            message: `Internal server error, Unable to process request, please try again later!`,
        });
    }

}

export const getMyCreatedRides= async (req: Request, res: Response) => {
    const userId = req.userId;

    try {
        const myCreatedRides = await prisma.ride.findMany({
            where: {
                driverId: userId,
            },
            include: {
                ridePassengers: {
                    select: {
                        status: true,
                        passenger: {
                            select: {
                                name: true,
                                phone: true,
                                //image: true,
                            },
                        },
                    },
                },
                _count: {
                    select: { ridePassengers: true },
                },
            },
            orderBy: {
                departureTime: "desc",
            },
        });

        return res.status(200).json({
            message: `Rides fetched successfully!`,
            rides: getMyCreatedRides,
        });

    } catch (error) {
        console.error(`Error occured while fetching created rides: ${error}`);
        return res.status(500).json({
            message: `Internal server Error, Unable to process request, Please try again later!`,
        });
    }
}

export const deleteRide = async (req: Request, res: Response) => {
    // conditions for safety - ownership, future ride
    // actions - ride status change, ridePassengers statuses change

    const rawBody = req.body;
    const result = deleteRideSchema.safeParse(rawBody);

    if(!result.success) {
        return res.status(422).json({
            message: `Input validation failed!`,
        });
    }

    try {

        const rideToCancel = await prisma.ride.findUnique({
            where: {
                id: result.data.id,
            },
        });

        if(!rideToCancel || rideToCancel.status === 'CANCELLED') {
            return res.status(404).json({
                message: `The ride you are trying to cancel does not exist!`,
            });
        }

        if(rideToCancel.driverId !== req.userId) {
            return res.status(409).json({
                message: `You are not the driver of the ride you are trying to cancel`,
            });
        }

        if(rideToCancel.departureTime <= new Date()) {
            return res.status(409).json({
                message: `The ride you are trying to cancel has already been completed!`,
            });
        }

        await prisma.$transaction([
            prisma.ride.update({
                where: { id: result.data?.id },
                data: { status: 'CANCELLED' },
            }),

            prisma.ridePassenger.updateMany({
                where: { ride_id: result.data?.id },
                data: { status: 'CANCELLED' },
            }),
        ]);

        return res.status(200).json({
            message: `Successfully cancelled(deleted) ride!`,
        });

    } catch (error) {
        console.error(`Error occured while processing request: ${error}`);
        return res.status(500).json({
            message: `Internal server error, Unable to process request, please try again later!`,
        });
    }
}

export const completeRide = async (req: Request, res: Response) => {
    const rawBody = req.body;
    const parsedBody = completeRideSchema.safeParse(rawBody);

    if(!parsedBody.success) {
        return res.status(422).json({
            message: `Input validation failed!`,
        });
    }
    const rideId = parsedBody.data.id;

    try {

        const rideToComplete = await prisma.ride.findUnique({
            where: {
                id: rideId,
            },
        });

        if(!rideToComplete || rideToComplete.status == 'CANCELLED'){
            return res.status(404).json({
                message: `The ride you are trying to complete does not exist!`
            });
        }

        if(rideToComplete.driverId !== req.userId) {
            return res.status(409).json ({
                message: `The ride you are trying to complete is not yours !`,
            });
        }
        
        if(rideToComplete.status == 'COMPLETED') {
            return res.status(409).json({
                message:`The ride you are trying to complete is already completed!`,
            });
        }

        const completeRideTxn = await prisma.$transaction(async (txn) => {
            const completedRide = await txn.ride.update({
                where: {
                    id: rideId,
                },
                data: {
                    status: 'COMPLETED',
                },
            });

            const completedRidePassengers = await txn.ridePassenger.updateMany({
                where: {
                    ride_id: rideId,
                    status: 'ACCEPTED',
                },
                data: {
                    status: 'COMPLETED',
                },
            });

            return { completedRide, completedRidePassengers };
        });

        return res.status(200).json({
            ride: completeRideTxn.completedRide,
            passengers: completeRideTxn.completedRidePassengers,
            message: `Ride is completed!`,
        });

    } catch (error) {
        console.error(`Error occured while procesing request : ${error}`);
        return res.status(500).json({
            message: `Internal server error, Unable to process request, please try again later!`
        });

    }
}