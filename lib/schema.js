export const typeDefs = `#graphql
  type Location {
    address: String
    city: String
    state: String
    zipCode: String
    country: String
  }

  type Dimensions {
    length: Float
    width: Float
    height: Float
  }

  type Shipment {
    id: ID!
    trackingNumber: String!
    shipperName: String!
    shipperContact: String
    carrierName: String!
    pickupLocation: Location
    deliveryLocation: Location
    status: String!
    priority: String!
    shipmentType: String
    weight: Float
    dimensions: Dimensions
    rate: Float
    estimatedDelivery: String
    actualDelivery: String
    isFlagged: Boolean
    flagReason: String
    notes: String
    createdBy: ID
    createdAt: String
    updatedAt: String
  }

  type User {
    id: ID!
    email: String!
    name: String!
    role: String!
    createdAt: String
  }

  type ShipmentConnection {
    shipments: [Shipment!]!
    totalCount: Int!
    pageInfo: PageInfo!
  }

  type PageInfo {
    currentPage: Int!
    totalPages: Int!
    hasNextPage: Boolean!
    hasPreviousPage: Boolean!
  }

  type AuthPayload {
    token: String!
    user: User!
  }

  type DeleteResponse {
    success: Boolean!
    message: String!
  }

  type DashboardStats {
    totalShipments: Int!
    inTransit: Int!
    deliveredToday: Int!
    flagged: Int!
  }

  input LocationInput {
    address: String
    city: String
    state: String
    zipCode: String
    country: String
  }

  input DimensionsInput {
    length: Float
    width: Float
    height: Float
  }

  input ShipmentInput {
    shipperName: String
    shipperContact: String
    carrierName: String
    pickupLocation: LocationInput
    deliveryLocation: LocationInput
    status: String
    priority: String
    shipmentType: String
    weight: Float
    dimensions: DimensionsInput
    rate: Float
    estimatedDelivery: String
    actualDelivery: String
    notes: String
  }

  type Query {
    shipments(
      status: String
      carrierName: String
      priority: String
      isFlagged: Boolean
      search: String
      page: Int
      limit: Int
      sortBy: String
      sortOrder: String
    ): ShipmentConnection!

    shipment(id: ID!): Shipment

    me: User

    dashboardStats: DashboardStats!
  }

  type Mutation {
    login(email: String!, password: String!): AuthPayload!
    createShipment(input: ShipmentInput!): Shipment!
    updateShipment(id: ID!, input: ShipmentInput!): Shipment!
    deleteShipment(id: ID!): DeleteResponse!
    toggleFlag(id: ID!, reason: String): Shipment!
  }
`;
