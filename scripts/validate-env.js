#!/usr/bin/env node
// @ts-nocheck

/**
 * Environment validation script for SplitPro production deployment
 * Validates required environment variables and their formats
 */

const requiredVars = {
  DATABASE_URL: {
    required: true,
    validator: (val) => val.startsWith('postgresql://'),
    description: 'PostgreSQL connection string'
  },
  NEXTAUTH_SECRET: {
    required: true,
    validator: (val) => val.length >= 32,
    description: 'NextAuth secret (min 32 characters)'
  },
  NEXTAUTH_URL: {
    required: true,
    validator: (val) => val.startsWith('http'),
    description: 'NextAuth URL'
  }
};

const betaVars = {
  INVITE_ONLY: {
    required: false,
    validator: (val) => ['true', 'false'].includes(val),
    description: 'Enable invite-only mode for beta'
  },
  DISABLE_EMAIL_SIGNUP: {
    required: false,
    validator: (val) => ['true', 'false'].includes(val),
    description: 'Disable email signup'
  },
  ENABLE_SENDING_INVITES: {
    required: false,
    validator: (val) => ['true', 'false'].includes(val),
    description: 'Enable sending invites'
  }
};

const optionalVars = {
  FROM_EMAIL: {
    required: false,
    validator: (val) => val.includes('@'),
    description: 'From email for sending invites'
  },
  EMAIL_SERVER_HOST: {
    required: false,
    validator: (val) => val.length > 0,
    description: 'SMTP server host'
  },
  GOOGLE_CLIENT_ID: {
    required: false,
    validator: (val) => val.length > 0,
    description: 'Google OAuth client ID'
  },
  GOOGLE_CLIENT_SECRET: {
    required: false,
    validator: (val) => val.length > 0,
    description: 'Google OAuth client secret'
  }
};

function validateEnvironment() {
  console.log('🔍 Validating SplitPro environment configuration...\n');

  let hasErrors = false;
  let warnings = [];

  // Check required variables
  console.log('✅ Required variables:');
  for (const [key, config] of Object.entries(requiredVars)) {
    const value = process.env[key];
    if (!value) {
      console.log(`❌ ${key}: MISSING - ${config.description}`);
      hasErrors = true;
    } else if (!config.validator(value)) {
      console.log(`❌ ${key}: INVALID - ${config.description}`);
      hasErrors = true;
    } else {
      console.log(`✅ ${key}: OK`);
    }
  }

  // Check beta configuration
  console.log('\n🎯 Beta configuration:');
  for (const [key, config] of Object.entries(betaVars)) {
    const value = process.env[key];
    if (value && !config.validator(value)) {
      console.log(`❌ ${key}: INVALID - ${config.description}`);
      hasErrors = true;
    } else if (value) {
      console.log(`✅ ${key}: ${value}`);
    } else {
      console.log(`⚠️  ${key}: not set (using default)`);
    }
  }

  // Check optional variables
  console.log('\n🔧 Optional features:');
  for (const [key, config] of Object.entries(optionalVars)) {
    const value = process.env[key];
    if (value) {
      if (!config.validator(value)) {
        console.log(`❌ ${key}: INVALID - ${config.description}`);
        hasErrors = true;
      } else {
        console.log(`✅ ${key}: configured`);
      }
    } else {
      warnings.push(`${key}: ${config.description}`);
    }
  }

  if (warnings.length > 0) {
    console.log('\n⚠️  Optional features not configured:');
    warnings.forEach(warning => console.log(`   ${warning}`));
  }

  // Final result
  console.log('\n' + '='.repeat(50));
  if (hasErrors) {
    console.log('❌ Environment validation FAILED');
    console.log('Please fix the issues above before deploying.');
    process.exit(1);
  } else {
    console.log('✅ Environment validation PASSED');
    console.log('Ready for deployment!');
  }
}

// ESM-compatible main detection
import { fileURLToPath } from 'url';
const isMain = process.argv[1] === fileURLToPath(import.meta.url);
if (isMain) {
  validateEnvironment();
}

export { validateEnvironment };
