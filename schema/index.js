import { GraphQLSchema, GraphQLObjectType, GraphQLString, GraphQLInt, GraphQLID, GraphQLList, GraphQLNonNull, GraphQLFloat, GraphQLScalarType } from 'graphql';

import User from './user/index.js';
import Realestate from './realestate/index.js';
import Booking from './booking/index.js';


const GraphQLDateTime = new GraphQLScalarType({
  name: 'DateTime',
  description: 'DateTime custom scalar type',
  serialize: (value) => {
    return value.toISOString();
  },
  parseValue: (value) => {
    return new Date(value);
  },
  parseLiteral: (ast) => {
    return new Date(ast.value);
  },
});


const UserType = new GraphQLObjectType({
  name: 'User',
  description: 'A user in the system',
  fields: () => ({
    _id: { type: new GraphQLNonNull(GraphQLID) },
    email: { type: new GraphQLNonNull(GraphQLString) },
    password: {
      type: GraphQLString,
      resolve: () => null, 
    },
    ownedRealestates: {
      type: new GraphQLList(RealestateType),
      resolve: (parent) => {
        return Realestate.find({ _id: { $in: parent.ownedRealestates } });
      },
    },
    bookings: {
      type: new GraphQLList(BookingType),
      resolve: (parent) => {
        return Booking.find({ user: parent._id });
      },
    },
  }),
});

const RealestateType = new GraphQLObjectType({
  name: 'Realestate',
  description: 'A real estate property',
  fields: () => ({
    _id: { type: new GraphQLNonNull(GraphQLID) },
    title: { type: new GraphQLNonNull(GraphQLString) },
    address: { type: new GraphQLNonNull(GraphQLString) },
    price: { type: new GraphQLNonNull(GraphQLFloat) },
    owner: {
      type: UserType,
      resolve: (parent) => {
        return User.findById(parent.owner);
      },
    },
    bookings: {
      type: new GraphQLList(BookingType),
      resolve: (parent) => {
        return Booking.find({ realestate: parent._id });
      },
    },
  }),
});

const BookingType = new GraphQLObjectType({
  name: 'Booking',
  description: 'A booking of a real estate',
  fields: () => ({
    _id: { type: new GraphQLNonNull(GraphQLID) },
    from: { type: new GraphQLNonNull(GraphQLDateTime) },
    to: { type: new GraphQLNonNull(GraphQLDateTime) },
    createdAt: { type: new GraphQLNonNull(GraphQLDateTime) },
    updatedAt: { type: new GraphQLNonNull(GraphQLDateTime) },
    realestate: {
      type: RealestateType,
      resolve: (parent) => {
        return Realestate.findById(parent.realestate);
      },
    },
    user: {
      type: UserType,
      resolve: (parent) => {
        return User.findById(parent.user);
      },
    },
  }),
});


const RootQueryType = new GraphQLObjectType({
  name: 'Query',
  description: 'The root query',
  fields: {
    users: {
      type: new GraphQLList(UserType),
      description: 'Get all users',
      resolve: () => {
        return User.find();
      },
    },

    user: {
      type: UserType,
      description: 'Get a user by ID',
      args: {
        _id: { type: new GraphQLNonNull(GraphQLID) },
      },
      resolve: (parent, args) => {
        return User.findById(args._id);
      },
    },

    realestates: {
      type: new GraphQLList(RealestateType),
      description: 'Get all real estates',
      resolve: () => {
        return Realestate.find();
      },
    },

    realestate: {
      type: RealestateType,
      description: 'Get a real estate by ID',
      args: {
        _id: { type: new GraphQLNonNull(GraphQLID) },
      },
      resolve: (parent, args) => {
        return Realestate.findById(args._id);
      },
    },

    bookings: {
      type: new GraphQLList(BookingType),
      description: 'Get all bookings',
      resolve: () => {
        return Booking.find();
      },
    },

    booking: {
      type: BookingType,
      description: 'Get a booking by ID',
      args: {
        _id: { type: new GraphQLNonNull(GraphQLID) },
      },
      resolve: (parent, args) => {
        return Booking.findById(args._id);
      },
    },
  },
});


const RootMutationType = new GraphQLObjectType({
  name: 'Mutation',
  description: 'The root mutation',
  fields: {
    userCreate: {
      type: UserType,
      description: 'Create a new user',
      args: {
        email: { type: new GraphQLNonNull(GraphQLString) },
        password: { type: new GraphQLNonNull(GraphQLString) },
      },
      resolve: async (parent, args) => {
        const newUser = new User({
          email: args.email,
          password: args.password, 
        });
        return newUser.save();
      },
    },

    realestateCreate: {
      type: RealestateType,
      description: 'Create a new real estate',
      args: {
        title: { type: new GraphQLNonNull(GraphQLString) },
        address: { type: new GraphQLNonNull(GraphQLString) },
        price: { type: new GraphQLNonNull(GraphQLFloat) },
        owner: { type: new GraphQLNonNull(GraphQLID) },
      },
      resolve: async (parent, args) => {
        const newRealestate = new Realestate({
          title: args.title,
          address: args.address,
          price: args.price,
          owner: args.owner,
        });

        const savedRealestate = await newRealestate.save();

        await User.findByIdAndUpdate(args.owner, {
          $push: { ownedRealestates: savedRealestate._id },
        });

        return savedRealestate;
      },
    },

    bookingCreate: {
      type: BookingType,
      description: 'Create a new booking',
      args: {
        realestateId: { type: new GraphQLNonNull(GraphQLID) },
        userId: { type: new GraphQLNonNull(GraphQLID) },
        from: { type: GraphQLDateTime },
        to: { type: GraphQLDateTime },
      },
      resolve: async (parent, args) => {
        const newBooking = new Booking({
          realestate: args.realestateId,
          user: args.userId,
          from: args.from || new Date(),
          to: args.to || new Date(new Date().getTime() + 7 * 24 * 60 * 60 * 1000),
        });
        return newBooking.save();
      },
    },

    bookingDelete: {
      type: BookingType,
      description: 'Delete a booking',
      args: {
        bookingId: { type: new GraphQLNonNull(GraphQLID) },
      },
      resolve: async (parent, args) => {
        const booking = await Booking.findById(args.bookingId);
        await Booking.findByIdAndRemove(args.bookingId);
        return booking;
      },
    },
  },
});

const schema = new GraphQLSchema({
  query: RootQueryType,
  mutation: RootMutationType,
});

export default schema;
