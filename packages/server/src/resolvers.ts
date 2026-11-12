import Role from "./models/Role.model.js";
import User from "./models/User.model.js";
import UserInRole from "./models/UserInRole.model.js";
import MenuItem from "./models/MenuItem.model.js";
import Category from "./models/Category.model.js";
import MenuCategory from "./models/MenuCategory.model.js";
import Order from "./models/Order.model.js";
import PaySetting from "./models/PaySetting.model.js";
import Package from "./models/Package.model.js";
import { json } from "express";
import { GraphQLScalarType, Kind } from "graphql";
import mongoose from "mongoose";
import crypto from "crypto";

import Mailbox from "./models/Mailbox.model.js";
import ShippingAddress from "./models/ShippingAddress.js";
import OrderRejection from "./models/OrderRejection.model.js";
import OrderBilling from "./models/OrderBilling.model.js";
import PendingCheckout from "./models/PendingCheckout.model.js";
import { log } from "./logger.js";
import { pubsub, ORDER_CREATED } from "./pubsub.js";
import {
  fulfillOrderFromPending,
  generateCheckoutTraceId,
} from "./services/fulfillOrder.js";
import {
  assertRiderAssignable,
  resolveRiderForAssignment,
  shouldValidateRiderChange,
} from "./services/riderAssignment.js";

const dateScalar = new GraphQLScalarType({
  name: "Date",
  description: "Date custom scalar type",
  serialize(value) {
    return value.getTime(); // Convert outgoing Date to integer for JSON
  },
  parseValue(value) {
    return new Date(value); // Convert incoming integer to Date
  },
  parseLiteral(ast) {
    if (ast.kind === Kind.INT) {
      return new Date(parseInt(ast.value, 10)); // Convert hard-coded AST string to integer and then to Date
    }
    return null; // Invalid hard-coded value (not an integer)
  },
});

const jsonScalar = new GraphQLScalarType({
  name: "Json",
  description: "Json custom scalar type",
  serialize(value) {
    return value; // Convert outgoing Date to integer for JSON
  },
  parseValue(value) {
    return json(value); // Convert incoming integer to Date
  },
});

const resolvers = {
  Subscription: {
    orderCreated: {
      // More on pubsub below
      subscribe: () => pubsub.asyncIterator(ORDER_CREATED),
    },
  },
  Json: jsonScalar,
  Query: {
    hello: () => {
      return "Hello World!";
    },
    getAllRoles: async () => {
      return await Role.find();
    },
    getCategories: async () => {
      return await Category.find();
    },

    getOrders: async () => {
      return await Order.find()
        .sort({ OrderDate: -1 })
        .populate("Rider")
        .populate("Restaurant");
    },

    getOrdersByRiderId: async (_, { Rider }) => {
      return await Order.find()
        .populate("Rider")
        .populate("Restaurant")
        .where("Rider")
        .equals(Rider)
        .where("OrderStatus")
        .ne("Delivered");
    },

    getOrdersByRestaurantId: async (_, { Restaurant }) => {
      return await Order.find()
        .populate("Rider")
        .populate("Restaurant")
        .where("Restaurant")
        .equals(Restaurant)
        .where("OrderStatus")
        .ne("Delivered");
    },

    getOrdersByDateAndTime: async (_, { StartDate, EndDate }) => {
      // console.log(StartDate);
      // console.log(EndDate);
      let startConverted = new Date(StartDate);
      let endConverted = new Date(EndDate);
      //console.log("StartDate", StartDate)
      //console.log("EndDate",EndDate)
      //console.log("endConverted", endConverted)
      //console.log("start",startConverted.toISOString());
      //console.log("End",endConverted.toISOString());
      let res = await Order.find({ OrderDate: { $gte: startConverted } })
        .populate("Rider")
        .populate("Restaurant")
        .populate("BillingInfo")
        .where("OrderDate")
        .lte(endConverted.getTime());
      //console.log(res.length);
      return res;
    },

    getPaySettings: async () => {
      return await PaySetting.find();
    },

    getOrderByBillingInfo: async (_, { BillingInfo }) => {
      return await Order.findOne({ BillingInfo })
        .populate("Rider")
        .populate("Restaurant")
        .populate("BillingInfo");
    },
  },

  Mutation: {
    //Hash
    createHash: (
      _,
      {
        authenticateTransaction,
        bname,
        baddr1,
        baddr2,
        bcountry,
        bstate,
        sname,
        saddr1,
        saddr2,
        sstate,
        scountry,
        chargetotal,
        checkoutoption,
        currency,
        email,
        hash_algorithm,
        language,
        hashExtended,
        oid,
        paymentMethod,
        phone,
        responseFailURL,
        responseSuccessURL,
        sharedsecret,
        storename,
        timezone,
        transactionNotificationURL,
        txndatetime,
        txntype,
      },
    ) => {
      // string to be hashed
      // authenticateTransaction +
      // "|" +
      // "|" +
      //   sharedsecret +
      // "|" +
      //   transactionNotificationURL +
      // "|" +
      // hashExtended +
      //   "|" +
      // responseFailURL +
      // "|" +
      // responseSuccessURL +
      // "|" +

      // FIELDS Backup for old hashing algorithm
      /*
      const str =
       
        */

      const str =
        baddr1 +
        "|" +
        baddr2 +
        "|" +
        bcountry +
        "|" +
        bname +
        "|" +
        bstate +
        "|" +
        chargetotal +
        "|" +
        checkoutoption +
        "|" +
        currency +
        "|" +
        email +
        "|" +
        hash_algorithm +
        "|" +
        language +
        "|" +
        oid +
        "|" +
        paymentMethod +
        "|" +
        phone +
        "|" +
        responseFailURL +
        "|" +
        responseSuccessURL +
        "|" +
        saddr1 +
        "|" +
        saddr2 +
        "|" +
        scountry +
        "|" +
        sname +
        "|" +
        sstate +
        "|" +
        storename +
        "|" +
        timezone +
        "|" +
        txndatetime +
        "|" +
        txntype;
      //console.log("PAYMENT DATASTRING", str);
      // secret or salt to be hashed with
      const secret =
        process.env.NODE_ENV === "development"
          ? process.env.SECRET
          : process.env.SECRET_LIVE;
      console.log("PAYMENT DATASTRING AND SECRET", str + " " + secret);

      // create a sha-256 hasher
      if (!sharedsecret || !secret) {
        throw new Error(
          "sharedsecret and secret is required for HMAC creation",
        );
      }
      const sha256Hasher = crypto.createHmac("sha256", secret);

      // hash the string
      // and set the output format
      const hash = sha256Hasher.update(str).digest("base64");
      //console.log(hash);
      // A unique sha256 hash 😃
      return { hash: hash };
    },

    //Roles
    createRole: (_, { description }) => {
      const identification = new Role({ description });
      return identification.save();
    },

    getRole: async (_, { _id }) => {
      return await Role.findOne({ _id });
    },

    getUserInRole: async (_, { UserID }) => {
      return await UserInRole.findOne({ UserID });
    },

    addUserToRole: async (_, { UserID, RoleID }) => {
      const checkRole = await UserInRole.findOne({ UserID });
      // console.log("checkRole is ", checkRole);
      if (checkRole === null) {
        const userPermision = new UserInRole({ UserID, RoleID });
        return userPermision.save();
      } else {
        return checkRole;
      }
    },

    //Users
    createUser: async (
      _,
      {
        Id,
        FirstName,
        LastName,
        Email,
        AddressLine1,
        AddressLine2,
        City,
        ContactNumber,
        OpeningHrs,
        category,
        MenuItems,
      },
    ) => {
      const checkUser = await User.findOne({ Id });
      // console.log(checkUser);
      if (checkUser === null) {
        const user = new User({
          Id,
          FirstName,
          LastName,
          Email,
          AddressLine1,
          AddressLine2,
          City,
          ContactNumber,
          OpeningHrs,
          category,
          MenuItems,
        });
        return user.save();
      } else {
        return checkUser;
      }
    },

    updateUser: async (
      _,
      {
        _id,
        FirstName,
        LastName,
        Email,
        AddressLine1,
        AddressLine2,
        City,
        ContactNumber,
      },
    ) => {
      const newUser = {
        _id,
        FirstName,
        LastName,
        Email,
        AddressLine1,
        AddressLine2,
        City,
        ContactNumber,
      };
      const user = await User.findOne({ _id });
      if (!user) throw new Error("User not found");
      Object.assign(user, newUser);
      return user.save();
    },

    createRestaurant: (
      _,
      {
        Id,
        FirstName,
        LastName,
        Email,
        AddressLine1,
        AddressLine2,
        City,
        ContactNumber,
        OpeningHrs,
        category,
        MenuItems,
        ImageName,
        Parish,
        deliveryFee,
      },
    ) => {
      const user = new User({
        Id,
        FirstName,
        LastName,
        Email,
        AddressLine1,
        AddressLine2,
        City,
        ContactNumber,
        OpeningHrs,
        category,
        MenuItems,
        ImageName,
        disabled: false,
        isAvailable: false,
        Parish,
        deliveryFee,
      });
      return user.save();
    },

    createStaff: async (
      _,
      {
        Id,
        FirstName,
        LastName,
        Email,
        AddressLine1,
        AddressLine2,
        City,
        ContactNumber,
        MenuItems,
        isAvailable,
        disabled,
        ImageName,
        Position,
        Parish,
      },
    ) => {
      const checkUser = await User.findOne({ Id });
      if (checkUser === null) {
        const user = new User({
          Id,
          FirstName,
          LastName,
          Email,
          AddressLine1,
          AddressLine2,
          City,
          ContactNumber,
          MenuItems,
          isAvailable,
          disabled,
          ImageName,
          Position,
          Parish,
        });
        return user.save();
      } else {
        return checkUser;
      }
    },

    updateStaff: async (
      _,
      {
        _id,
        MenuItems,
        FirstName,
        LastName,
        Email,
        AddressLine1,
        AddressLine2,
        City,
        ContactNumber,
        isAvailable,
        disabled,
        ImageName,
        Position,
        Parish,
      },
    ) => {
      const newUser = {
        _id,
        MenuItems,
        FirstName,
        LastName,
        Email,
        AddressLine1,
        AddressLine2,
        City,
        ContactNumber,
        isAvailable,
        disabled,
        ImageName,
        Position,
        Parish,
      };
      const user = await User.findOne({ _id });
      if (!user) throw new Error("User not found");
      Object.assign(user, newUser);
      return user.save();
    },

    getUser: async (_, { Id }) => {
      return await User.findOne({ Id }).populate({
        path: "category",
        model: "category",
      });
    },

    //Categories
    createCategory: (_, { Id, Name }) => {
      const category = new Category({ Id, Name });
      return category.save();
    },

    getMenucategories: async (_, { Id }) => {
      return await User.findOne({ Id });
    },

    //Menus
    createMenuItem: (
      _,
      { RetaurantID, MenuCategory, ItemName, ItemCost, ItemDescription },
    ) => {
      const menuItem = new MenuItem({
        RetaurantID,
        MenuCategory,
        ItemName,
        ItemCost,
        ItemDescription,
      });
      return menuItem.save();
    },

    createMenuCategory: (_, { restaurant, Category }) => {
      const menuCategory = new MenuCategory({ restaurant, Category });
      return menuCategory.save();
    },

    //Orders
    createOrder: async (
      _,
      {
        Id,
        OrderItems,
        OrderStatus,
        OrderTotal,
        OrderDate,
        Rider,
        BillingInfo,
        DeliveryAddress,
        PaymentMethod,
        AdditionalInfo,
        DeliveryFee,
        GCT,
        ServiceCharge,
        CartTotal,
        OrderType,
        Restaurant,
      },
    ) => {
      if (Rider != null && Rider !== "") {
        const riderUser = await resolveRiderForAssignment(Rider);
        if (riderUser == null) {
          throw new Error("Rider is not available for assignment");
        }
      } else if (OrderStatus === "Not Assigned") {
        log.info({
          event: "order.no_assignable_rider",
          orderStatus: OrderStatus,
        });
      }

      const orderItem = new Order({
        Id,
        OrderItems,
        OrderStatus,
        OrderTotal,
        OrderDate,
        ...(Rider != null && Rider !== "" ? { Rider } : {}),
        BillingInfo,
        DeliveryAddress,
        PaymentMethod,
        AdditionalInfo,
        DeliveryFee,
        GCT,
        ServiceCharge,
        CartTotal,
        OrderType,
        Restaurant,
      });
      const newOrder = await orderItem.save();
      const orderId = newOrder._id;
      // console.log(newOrder)
      // console.log(orderId);

      const finalOrder = await Order.find()
        .where("_id")
        .equals(orderId)
        .populate("Rider")
        .populate("Restaurant")
        .populate("BillingInfo");
      //console.log(finalOrder);
      pubsub.publish(ORDER_CREATED, { orderCreated: finalOrder[0] });

      return finalOrder[0];
    },

    //Billing
    createPendingCheckout: async (
      _,
      {
        userId,
        cartItems,
        orderItems,
        deliveryAddress,
        paymentMethod,
        additionalInfo,
        orderTotal,
        deliveryFee,
        gct,
        serviceCharge,
        cartTotal,
        restaurant,
        generalLocation,
        riderId,
      },
    ) => {
      if (riderId != null && riderId !== "") {
        const riderUser = await resolveRiderForAssignment(riderId);
        if (riderUser == null) {
          throw new Error("Rider is not available for assignment");
        }
      }

      const pendingId = crypto.randomUUID();
      const checkoutTraceId = generateCheckoutTraceId();

      const pending = new PendingCheckout({
        pendingId,
        userId,
        cartItems,
        orderItems,
        deliveryAddress,
        paymentMethod,
        additionalInfo,
        orderTotal,
        deliveryFee,
        gct,
        serviceCharge,
        cartTotal,
        restaurant,
        generalLocation,
        riderId: riderId || undefined,
        status: "pending",
        checkoutTraceId,
      });

      await pending.save();

      log.info({
        event: "checkout.pending_created",
        pendingId,
        checkoutTraceId,
        userId,
        restaurantId: restaurant,
        cartItemCount: Array.isArray(orderItems) ? orderItems.length : 0,
        chargetotal: orderTotal,
      });

      return {
        pendingId,
        checkoutTraceId,
        status: pending.status,
      };
    },

    createOrderBilling: async (
      _,
      {
        oId,
        txndate,
        ccbin,
        processor,
        saddr2,
        saddr1,
        cccountry,
        Expmonth,
        hashalgorithm,
        endpointTransactionId,
        currency,
        processorresponse_code,
        chargetotal,
        email,
        terminalid,
        associationResponseCode,
        approvalcode,
        expyear,
        responsehash,
        responsecode3dsecure,
        bstate,
        schemeTransactionId,
        tdate,
        installmentsinterest,
        bname,
        phone,
        ccbrand,
        sname,
        sstate,
        refnumber,
        txntype,
        paymentMethod,
        txndatetime,
        cardnumber,
        ipgTransactionId,
        scountry,
        baddr1,
        bcountry,
        baddr2,
        status,
      },
    ) => {
      const orderBilling = new OrderBilling({
        oId,
        txndate,
        ccbin,
        processor,
        saddr2,
        saddr1,
        cccountry,
        Expmonth,
        hashalgorithm,
        endpointTransactionId,
        currency,
        processorresponse_code,
        chargetotal,
        email,
        terminalid,
        associationResponseCode,
        approvalcode,
        expyear,
        responsehash,
        responsecode3dsecure,
        bstate,
        schemeTransactionId,
        tdate,
        installmentsinterest,
        bname,
        phone,
        ccbrand,
        sname,
        sstate,
        refnumber,
        txntype,
        paymentMethod,
        txndatetime,
        cardnumber,
        ipgTransactionId,
        scountry,
        baddr1,
        bcountry,
        baddr2,
        status,
      });
      const newBilling = await orderBilling.save();
      log.info({
        event: "payment.billing_created",
        billingId: newBilling._id,
        oId,
        status: newBilling.status,
      });
      return newBilling;
    },

    getOrdersByUserId: async (_, { Id }) => {
      return await Order.find()
        .sort({ OrderDate: -1 })
        .populate("Rider")
        .populate("Restaurant")
        .where("Id")
        .equals(Id);
    },

    getOrdersByRiderId: async (_, { Rider }) => {
      return await Order.find()
        .populate("Rider")
        .populate("Restaurant")
        .where("Rider")
        .equals(Rider)
        .where("OrderStatus")
        .ne("Delivered");
    },

    getOrdersByRiderIdAnDate: async (_, { Rider, StartDate, EndDate }) => {
      //console.log(StartDate);
      //console.log(EndDate);
      // console.log(Rider);
      let startConverted = new Date(StartDate);
      let endConverted = new Date(EndDate);

      let res = await Order.find({ OrderDate: { $gte: startConverted } })
        .where("Rider")
        .equals(Rider)
        .where("OrderStatus")
        .equals("Delivered")
        .where("OrderDate")
        .lte(endConverted.getTime());
      //console.log(res);
      return res;
    },

    getOrders: async () => {
      return await Order.find().populate("Rider").populate("Restaurant");
    },

    updateOrder: async (
      _,
      {
        _id,
        Id,
        OrderItems,
        OrderStatus,
        OrderTotal,
        OrderDate,
        Rider,
        DeliveryAddress,
        PaymentMethod,
        AdditionalInfo,
        DeliveryFee,
        GCT,
        ServiceCharge,
        CartTotal,
        OrderType,
        forceRiderAssignment,
      },
    ) => {
      let newOrder = {
        _id,
        Id,
        OrderItems,
        OrderStatus,
        OrderTotal,
        OrderDate,
        Rider,
        DeliveryAddress,
        PaymentMethod,
        AdditionalInfo,
        DeliveryFee,
        GCT,
        ServiceCharge,
        CartTotal,
        OrderType,
      };
      //console.log(newOrder);
      const order = await Order.findOne({ _id });
      if (!order) throw new Error("Order not found");
      if (order.OrderStatus === "Cancelled") {
        console.log("Already Cancelled");
        return order;
      }
      const user = await User.findOne({ Id });
      if (!user) throw new Error("User not found");

      const currentRiderId = order.Rider?.toString() ?? "";
      if (shouldValidateRiderChange(currentRiderId, Rider)) {
        await assertRiderAssignable(Rider, forceRiderAssignment);
      }

      Object.assign(order, newOrder);
      order.save();
      const order2 = await Order.find()
        .populate("Rider")
        .where("_id")
        .equals(_id);
      //console.log(order2);
      if (
        newOrder.OrderStatus === "Cancelled" &&
        (order.OrderStatus === "Pending" ||
          order.OrderStatus === "Not Assigned")
      ) {
        return {
          _id: order._id,
          Id: order.Id,
          OrderItems: order.OrderItems,
          OrderStatus: order.OrderStatus,
          OrderTotal: order.OrderTotal,
          OrderDate: order.OrderDate,
          Rider: order2[0].Rider,
          DeliveryAddress: order.DeliveryAddress,
          PaymentMethod: order.PaymentMethod,
          AdditionalInfo: order.AdditionalInfo,
          DeliveryFee: order.DeliveryFee,
          GCT: order.GCT,
          ServiceCharge: order.ServiceCharge,
          CartTotal: order.CartTotal,
          OrderType: order.OrderType,
          userName: user.FirstName,
          userEmail: user.Email,
        };
      } else {
        // console.log("unchanged", order.OrderStatus);
        // console.log("Rider", order.Rider);
        return {
          _id: order._id,
          Id: order.Id,
          OrderItems: order.OrderItems,
          OrderStatus: order.OrderStatus,
          OrderTotal: order.OrderTotal,
          OrderDate: order.OrderDate,
          Rider: order2[0].Rider,
          DeliveryAddress: order.DeliveryAddress,
          PaymentMethod: order.PaymentMethod,
          AdditionalInfo: order.AdditionalInfo,
          DeliveryFee: order.DeliveryFee,
          GCT: order.GCT,
          ServiceCharge: order.ServiceCharge,
          CartTotal: order.CartTotal,
          OrderType: order.OrderType,
          userName: user.FirstName,
          userEmail: user.Email,
        };
      }
    },

    updatePaySetting: async (
      _,
      {
        _id,
        perDeliveryEnabled,
        percentagePerOrderTotal,
        value,
        deliveryFee,
        closed,
        badWeather,
        holiday,
        message,
      },
    ) => {
      try {
        console.log("Updating pay settings");
        let newPaySetting = {
          _id,
          perDeliveryEnabled,
          percentagePerOrderTotal,
          value,
          deliveryFee,
        };
        //console.log(newPaySetting);
        const paySetting = await PaySetting.findOne({ _id });
        if (!paySetting) throw new Error("PaySetting not found");
        Object.assign(paySetting, newPaySetting);
        return paySetting.save();
      } catch (err) {
        console.log(err);
      }
    },

    //Reastaurants
    getRestaurants: async () => {
      return await User.find()
        .populate("category")
        .where("OpeningHrs")
        .ne(null)
        .where("category")
        .ne(null);
      //console.log(res);
      //return res;
    },

    getRestaurant: async (_, { _id }) => {
      return await User.findOne({ _id }).populate("category");
      //console.log(res);
      //return res;
    },

    //Riders (Parish optional for backward compatibility with clients that send getRiders(Parish))
    getRiders: async (_, { Parish }) => {
      const query = User.find()
        .where("isAvailable")
        .ne(null)
        .where("disabled")
        .ne(null)
        .where("Position")
        .equals("Rider");
      if (Parish != null && Parish !== "") {
        query.where("Parish").equals(Parish);
      }
      return await query;
    },

    getRidersByParish: async (_, { Parish }) => {
      return await User.find()
        .where("isAvailable")
        .ne(null)
        .where("disabled")
        .ne(null)
        .where("Position")
        .equals("Rider")
        .where("Parish")
        .equals(Parish);
      //console.log(res);
      //return res;
    },

    //Staff
    getStaff: async () => {
      return await User.find()
        .where("isAvailable")
        .ne(null)
        .where("disabled")
        .ne(null)
        .where("category")
        .equals(null);
      //console.log(res);
      //return res;
    },

    getRider: async (_, { _id }) => {
      return await User.findOne({ _id })
        .where("isAvailable")
        .ne(null)
        .where("disabled")
        .ne(null);
      //console.log(res);
      //return res;
    },

    updateRestaurantStatus: async (_, { _id, isAvailable, disabled }) => {
      const user = await User.findOne({ _id });
      if (!user) throw new Error("User not found");
      user.isAvailable =
        isAvailable !== null && isAvailable !== undefined ? isAvailable : true;
      user.disabled =
        disabled !== null && disabled !== undefined ? disabled : false;
      return user.save();
    },

    updateRiderStatus: async (_, { _id, isAvailable, disabled }) => {
      //console.log(newPaySetting);
      const user = await User.findOne({ _id });
      if (!user) throw new Error("User not found");
      user.isAvailable =
        isAvailable !== null && isAvailable !== undefined ? isAvailable : true;
      user.disabled =
        disabled !== null && disabled !== undefined ? disabled : false;
      return user.save();
    },

    //Packages
    getPackageById: async (_, { TrackingNumber }) => {
      let packFound = await Package.findOne({ TrackingNumber }).populate(
        "Customer",
      );
      //console.log('pack found is')
      //console.log(packFound);
      return packFound;
    },

    addPackage: async (
      _,
      { PackageInfo, Customer, TrackingNumber, Pickup, Deliver },
    ) => {
      //console.log('im here');
      let id = new mongoose.Types.ObjectId(Customer);
      //console.log(id)
      const Pack = new Package({
        PackageInfo,
        Customer: id,
        TrackingNumber,
        Pickup,
        Deliver,
      });
      const newPack = await Pack.save();

      const packId = newPack._id;
      //console.log(newPack)
      //console.log(packId);

      const finalPack = await Package.find()
        .where("_id")
        .equals(packId)
        .populate("Customer");
      //console.log(finalPack);

      return finalPack[0];
    },

    updateContactAndAddress: async (
      _,
      { _id, ALine1, ALine2, City, Contact },
    ) => {
      let newUser = {
        _id,
        FirstName: "",
        LastName: "",
        Email: "",
        AddressLine1: ALine1,
        AddressLine2: ALine2,
        City: City,
        ContactNumber: Contact,
      };
      //console.log(newPaySetting);
      const user = await User.findOne({ _id });
      if (!user) throw new Error("User not found");
      newUser.FirstName = user.FirstName ?? "";
      newUser.LastName = user.LastName ?? "";
      newUser.Email = user.LastName ?? "";
      Object.assign(user, newUser);
      return user.save();
    },

    //Mailbox
    getMailboxById: async (_, { Uid }) => {
      let mBoxFound = await Mailbox.findOne({ Uid }).populate("Uid");
      //console.log('mailbox found is')
      //console.log(mBoxFound);
      return mBoxFound;
    },

    addMailbox: async (_, { Status, Uid, MailboxNum }) => {
      let mBoxFound = await Mailbox.findOne({ Uid }).populate("Uid");
      if (mBoxFound === null) {
        //console.log('im here');
        let id = new mongoose.Types.ObjectId(Uid);
        //console.log(id)
        const mBox = new Mailbox({ Status, Uid: id, MailboxNum });
        const newmBox = await mBox.save();

        const mBoxId = newmBox._id;
        //console.log(newmBox)
        //console.log(mBoxId);

        const finalMBox = await Mailbox.find()
          .where("_id")
          .equals(mBoxId)
          .populate("Uid");
        //console.log(finalMBox);

        return finalMBox[0];
      } else {
        return mBoxFound;
      }
    },

    getMailboxByMbox: async (_, { MailboxNum }) => {
      let mBoxFound = await Mailbox.findOne({ MailboxNum }).populate("Uid");
      // console.log('mailbox found is')
      // console.log(mBoxFound);
      return mBoxFound;
    },

    updateRestaurantById: async (
      _,
      {
        _id,
        Id,
        FirstName,
        LastName,
        Email,
        AddressLine1,
        AddressLine2,
        City,
        ContactNumber,
        OpeningHrs,
        category,
        MenuItems,
        ImageName,
        Parish,
        deliveryFee,
      },
    ) => {
      let newRestaurantUser = {
        _id,
        Id,
        FirstName,
        LastName,
        Email,
        AddressLine1,
        AddressLine2,
        City,
        ContactNumber,
        OpeningHrs,
        category,
        MenuItems,
        ImageName,
        Parish,
        deliveryFee,
      };

      const user = await User.findOne({ _id });
      if (!user) throw new Error("User not found");
      Object.assign(user, newRestaurantUser);
      return user.save();
    },

    updateShippingAddress: async (_, { _id, AirFreight, SeaFreight }) => {
      let newShippingAddress = {
        _id: _id,
        AirFreight: AirFreight,
        SeaFreight: SeaFreight,
      };

      //console.log(newShippingAddress);

      const shippingAddress = await ShippingAddress.findOne({ _id });
      if (!shippingAddress) throw new Error("ShippingAddress not found");
      //console.log(shippingAddress);
      shippingAddress.AirFreight = newShippingAddress.AirFreight;
      shippingAddress.SeaFreight = newShippingAddress.SeaFreight;
      return shippingAddress.save();
    },

    fetchShippingAddress: async () => {
      return await ShippingAddress.find();
    },

    getCategories: async () => {
      return await Category.find();
    },

    createOrderRejection: async (_, { OrderId, RejectionList }) => {
      // console.log(RejectionList)
      let orderrejection = new OrderRejection({ OrderId, RejectionList });
      return await orderrejection.save();
    },

    updateOrderRejection: async (_, { _id, OrderId, RejectionList }) => {
      //console.log('im here', _id)
      let orderrejection = await OrderRejection.findOne({ _id });
      if (!orderrejection) throw new Error("OrderRejection not found");
      //console.log(orderrejection)
      let refListUpdated = orderrejection.RejectionList.concat(
        RejectionList[RejectionList.length - 1],
      );
      orderrejection.RejectionList = refListUpdated;
      //console.log(orderrejection);
      return await orderrejection.save();
    },

    getOrderRejection: async (_, { OrderId }) => {
      return await OrderRejection.findOne({ OrderId });
    },

    fetchPaySettings: async () => {
      return await PaySetting.find();
    },
  },
};

export default resolvers;
// module.exports = resolvers;
