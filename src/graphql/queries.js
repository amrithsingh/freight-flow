import { gql } from '@apollo/client/core';

export const LOGIN = gql`
  mutation Login($email: String!, $password: String!) {
    login(email: $email, password: $password) {
      token
      user { id email name role }
    }
  }
`;

export const GET_ME = gql`
  query Me { me { id email name role } }
`;

export const GET_DASHBOARD_STATS = gql`
  query DashboardStats { dashboardStats { totalShipments inTransit deliveredToday flagged } }
`;

export const GET_SHIPMENTS = gql`
  query Shipments(
    $status: String, $carrierName: String, $priority: String,
    $isFlagged: Boolean, $search: String,
    $page: Int, $limit: Int, $sortBy: String, $sortOrder: String
  ) {
    shipments(
      status: $status, carrierName: $carrierName, priority: $priority,
      isFlagged: $isFlagged, search: $search,
      page: $page, limit: $limit, sortBy: $sortBy, sortOrder: $sortOrder
    ) {
      shipments {
        id trackingNumber shipperName shipperContact carrierName
        pickupLocation { address city state zipCode country }
        deliveryLocation { address city state zipCode country }
        status priority shipmentType weight
        dimensions { length width height }
        rate estimatedDelivery actualDelivery
        isFlagged flagReason notes createdAt updatedAt
      }
      totalCount
      pageInfo { currentPage totalPages hasNextPage hasPreviousPage }
    }
  }
`;

export const GET_SHIPMENT = gql`
  query Shipment($id: ID!) {
    shipment(id: $id) {
      id trackingNumber shipperName shipperContact carrierName
      pickupLocation { address city state zipCode country }
      deliveryLocation { address city state zipCode country }
      status priority shipmentType weight
      dimensions { length width height }
      rate estimatedDelivery actualDelivery
      isFlagged flagReason notes createdBy createdAt updatedAt
    }
  }
`;

export const CREATE_SHIPMENT = gql`
  mutation CreateShipment($input: ShipmentInput!) {
    createShipment(input: $input) {
      id trackingNumber status
    }
  }
`;

export const UPDATE_SHIPMENT = gql`
  mutation UpdateShipment($id: ID!, $input: ShipmentInput!) {
    updateShipment(id: $id, input: $input) {
      id trackingNumber shipperName carrierName status priority rate
      pickupLocation { city state }
      deliveryLocation { city state }
      isFlagged flagReason
    }
  }
`;

export const DELETE_SHIPMENT = gql`
  mutation DeleteShipment($id: ID!) {
    deleteShipment(id: $id) { success message }
  }
`;

export const TOGGLE_FLAG = gql`
  mutation ToggleFlag($id: ID!, $reason: String) {
    toggleFlag(id: $id, reason: $reason) {
      id isFlagged flagReason
    }
  }
`;
