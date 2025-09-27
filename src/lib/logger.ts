/**
 * Structured logging utility for SplitPro
 * Provides consistent logging with request IDs and context
 */

import { nanoid } from 'nanoid';

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface LogContext {
  requestId?: string;
  userId?: number;
  action?: string;
  metadata?: Record<string, unknown>;
}

class Logger {
  private isDevelopment = process.env.NODE_ENV === 'development';

  private formatLog(level: LogLevel, message: string, context?: LogContext) {
    const timestamp = new Date().toISOString();
    const logEntry = {
      timestamp,
      level,
      message,
      ...context,
      environment: process.env.NODE_ENV,
    };

    if (this.isDevelopment) {
      // Pretty print in development
      const prefix = `[${timestamp}] ${level.toUpperCase()}`;
      const contextStr = context ? ` ${JSON.stringify(context)}` : '';
      console.log(`${prefix}: ${message}${contextStr}`);
    } else {
      // JSON format for production
      console.log(JSON.stringify(logEntry));
    }
  }

  debug(message: string, context?: LogContext) {
    if (this.isDevelopment) {
      this.formatLog('debug', message, context);
    }
  }

  info(message: string, context?: LogContext) {
    this.formatLog('info', message, context);
  }

  warn(message: string, context?: LogContext) {
    this.formatLog('warn', message, context);
  }

  error(message: string, error?: Error | unknown, context?: LogContext) {
    const errorContext = {
      ...context,
      error: error instanceof Error ? {
        name: error.name,
        message: error.message,
        stack: error.stack,
      } : error,
    };
    this.formatLog('error', message, errorContext);
  }

  // Create a child logger with preset context
  child(context: LogContext): Logger {
    const childLogger = new Logger();
    const originalFormatLog = childLogger.formatLog.bind(childLogger);
    
    childLogger.formatLog = (level: LogLevel, message: string, additionalContext?: LogContext) => {
      const mergedContext = { ...context, ...additionalContext };
      originalFormatLog(level, message, mergedContext);
    };

    return childLogger;
  }
}

// Create global logger instance
export const logger = new Logger();

// Request ID generator
export function generateRequestId(): string {
  return nanoid(10);
}

// Middleware helper for tRPC
export function createRequestLogger(requestId: string, userId?: number) {
  return logger.child({ requestId, userId });
}

