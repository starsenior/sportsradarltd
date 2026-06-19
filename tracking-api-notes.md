# Tracking API Implementation Notes

## FedEx Track API v1

**Endpoint:** POST /track/v1/trackingnumbers
**Base URL:** https://apis.fedex.com (production) or https://apis-sandbox.fedex.com (sandbox)
**Auth:** OAuth2 Bearer token

**Request Body:**
```json
{
  "includeDetailedScans": true,
  "trackingInfo": [
    {
      "trackingNumberInfo": {
        "trackingNumber": "794644790138"
      }
    }
  ]
}
```

**Response Structure:**
- transactionId
- output.completeTrackResults[].trackResults[].latestStatusDetail.statusByLocale (e.g., "Delivered")
- output.completeTrackResults[].trackResults[].latestStatusDetail.code (e.g., "DL" for delivered)
- output.completeTrackResults[].trackResults[].dateAndTimes[] (look for type "ACTUAL_DELIVERY")

**Delivery Status Codes:**
- DL = Delivered
- IT = In Transit
- PU = Picked Up
- OD = Out for Delivery

## DHL Shipment Tracking API

**Endpoint:** GET /shipments
**Base URL:** https://api-eu.dhl.com/track (production) or https://api-test.dhl.com/track (test)
**Auth:** API Key in header (DHL-API-Key)

**Request:**
GET /shipments?trackingNumber={trackingNumber}

**Query Parameters:**
- trackingNumber (required): The tracking number
- service (optional): dgf, dsc, ecommerce, express, freight, parcel-de, etc.
- language (optional): en (default)

**Response Structure:**
```json
{
  "url": "/track/shipments?trackingNumber=...",
  "shipments": [
    {
      "id": "GMDBD8E9CCE94842E495B7",
      "service": "ecommerce",
      "origin": {...},
      "destination": {...},
      "status": {
        "timestamp": "2023-01-15T10:30:00Z",
        "location": {...},
        "statusCode": "delivered",
        "status": "Delivered",
        "description": "Shipment delivered"
      },
      "events": [...]
    }
  ]
}
```

**Delivery Status Codes:**
- delivered = Package delivered
- transit = In transit
- out-for-delivery = Out for delivery
- failure = Delivery failed

## UPS Tracking API (existing)

Uses OAuth2 with client credentials
Endpoint: /api/track/v1/details/{trackingNumber}

## USPS Tracking API (existing)

Uses OAuth2 with client credentials
Endpoint: /tracking/v3/tracking/{trackingNumber}

