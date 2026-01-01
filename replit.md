# 受注一元管理システム (Order Management System)

## Overview

This is a unified order management system designed to consolidate orders from multiple e-commerce platforms (Amazon JP, Amazon US, and Shopify) into a single dashboard. The system enables efficient order tracking, shipment registration, and automatic synchronization with external e-commerce platforms.

The application follows a modern admin dashboard pattern inspired by Linear and Notion, with a focus on Japanese typography and professional, data-first design. It provides functionality for viewing orders, managing shipments, configuring store connections, and monitoring synchronization logs.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript
- **Routing**: Wouter (lightweight React router)
- **State Management**: TanStack React Query for server state
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with custom CSS variables for theming (light/dark mode support)
- **Build Tool**: Vite with React plugin

### Backend Architecture
- **Runtime**: Node.js with Express.js
- **Language**: TypeScript (ESM modules)
- **API Pattern**: RESTful JSON API endpoints under `/api/*`
- **Development**: Vite dev server with HMR proxied through Express

### Data Storage
- **Database**: PostgreSQL
- **ORM**: Drizzle ORM with drizzle-zod for schema validation
- **Schema Location**: `shared/schema.ts` (shared between frontend and backend)
- **Migrations**: Managed via `drizzle-kit push`

### Key Design Decisions

1. **Monorepo Structure**: Client code in `client/`, server code in `server/`, shared types in `shared/`
2. **Path Aliases**: `@/*` for client source, `@shared/*` for shared code
3. **Token Encryption**: AES-256-GCM encryption for storing OAuth tokens with development fallback
4. **Japanese-First Design**: UI text, formatting, and typography optimized for Japanese language

### Database Schema
The system models:
- **Stores**: E-commerce platform connections (Amazon JP/US, Shopify)
- **Connections**: OAuth tokens and API credentials per store
- **Orders**: Unified order records with customer and shipping information
- **Order Items**: Line items within orders
- **Shipments**: Tracking information linked to orders
- **Sync Logs**: Audit trail for platform synchronization

## External Dependencies

### Database
- PostgreSQL (required, configured via `DATABASE_URL` environment variable)

### E-Commerce Platforms (Integration Ready)
- Amazon JP (SP-API)
- Amazon US (SP-API)  
- Shopify (Admin API)

### Environment Variables
- `DATABASE_URL`: PostgreSQL connection string (required)
- `ENCRYPTION_KEY`: Key for encrypting OAuth tokens (required in production, optional in development)

### Key NPM Packages
- `drizzle-orm` / `drizzle-kit`: Database ORM and migrations
- `@tanstack/react-query`: Server state management
- `@radix-ui/*`: Accessible UI primitives
- `react-hook-form` + `zod`: Form handling with validation
- `date-fns`: Date formatting with Japanese locale support