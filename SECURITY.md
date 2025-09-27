# SplitPro Security Guidelines

## Environment Security

### Required Security Environment Variables

```bash
# Strong secrets (minimum 32 characters)
NEXTAUTH_SECRET="your-strong-secret-here-min-32-chars"

# Database security
DATABASE_URL="postgresql://user:password@host:port/db?sslmode=require"

# Production URLs
NEXTAUTH_URL="https://your-domain.com"
```

### Optional Security Enhancements

```bash
# Rate limiting (implemented in middleware)
ENABLE_RATE_LIMITING=true

# Additional security headers
ENABLE_STRICT_CSP=true

# Audit logging
ENABLE_AUDIT_LOGS=true
```

## Database Security

### Connection Security
- Always use SSL connections in production (`sslmode=require`)
- Use connection pooling (PgBouncer) to limit connections
- Create separate DB users for different purposes:
  - App user: Limited permissions for normal operations
  - Migration user: DDL permissions for deployments
  - Read-only user: For analytics and backups

### User Permissions
```sql
-- Create limited app user
CREATE USER splitpro_app WITH PASSWORD 'strong-password';
GRANT CONNECT ON DATABASE splitpro TO splitpro_app;
GRANT USAGE ON SCHEMA public TO splitpro_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO splitpro_app;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO splitpro_app;

-- Create read-only user for analytics
CREATE USER splitpro_readonly WITH PASSWORD 'strong-password';
GRANT CONNECT ON DATABASE splitpro TO splitpro_readonly;
GRANT USAGE ON SCHEMA public TO splitpro_readonly;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO splitpro_readonly;
```

## Application Security

### Authentication
- NextAuth.js with database sessions (more secure than JWT for sensitive data)
- Session expiry: 7 days with 24-hour refresh
- Secure cookies in production (httpOnly, sameSite: 'lax')
- CSRF protection enabled by default

### Rate Limiting
- Sign-in attempts: 5 per 15 minutes per IP
- Email verification: 3 per 5 minutes per IP
- API calls: 100 per minute per IP
- Consider Redis for distributed rate limiting

### Input Validation
- All inputs validated with Zod schemas
- tRPC provides automatic type safety
- SQL injection protection via Prisma ORM
- XSS protection via React's built-in escaping

### Security Headers
- X-Frame-Options: DENY
- X-Content-Type-Options: nosniff
- X-XSS-Protection: 1; mode=block
- Referrer-Policy: strict-origin-when-cross-origin
- Content Security Policy (CSP) in production

## Data Protection

### Personal Data
- User emails, names, phone numbers
- PIX keys (financial data)
- WhatsApp phone numbers

### Encryption Recommendations
```bash
# For sensitive fields, consider encryption at rest
# Example: PIX keys should be encrypted
ALTER TABLE "UserPixKey" ADD COLUMN "pixKeyEncrypted" TEXT;
-- Migrate existing data with encryption
-- Remove plain text column after migration
```

### LGPD/GDPR Compliance
- User consent for data processing
- Data retention policies
- Right to deletion (implement user data export/deletion)
- Privacy policy in Portuguese

## Infrastructure Security

### Docker Security
```dockerfile
# Use non-root user
RUN addgroup -g 1001 -S nodejs
RUN adduser -S nextjs -u 1001
USER nextjs
```

### Secrets Management
- Use Docker secrets or cloud secret managers
- Never commit secrets to git
- Rotate secrets regularly
- Use environment-specific secrets

### Network Security
- Use HTTPS only in production
- Configure firewall rules (only necessary ports)
- Use private networks for database connections
- Consider VPN for administrative access

## Monitoring & Incident Response

### Security Monitoring
- Failed authentication attempts
- Unusual API usage patterns
- Database connection failures
- Error rate spikes

### Logging
- Structured JSON logs in production
- Request IDs for tracing
- User actions audit trail
- No sensitive data in logs

### Incident Response
1. Identify the security incident
2. Contain the threat
3. Assess the damage
4. Notify affected users (if required by law)
5. Fix the vulnerability
6. Document lessons learned

## Backup & Recovery

### Database Backups
- Automated daily backups
- Encrypted backup storage
- Regular restore testing
- Off-site backup storage

### Disaster Recovery
- Document RTO (Recovery Time Objective): 4 hours
- Document RPO (Recovery Point Objective): 1 hour
- Test disaster recovery procedures quarterly
- Keep emergency contact list updated

## Security Checklist for Deployment

### Pre-deployment
- [ ] Strong NEXTAUTH_SECRET generated
- [ ] Database uses SSL connections
- [ ] No secrets in environment variables
- [ ] Rate limiting configured
- [ ] Security headers enabled
- [ ] CSP policy configured

### Post-deployment
- [ ] SSL certificate valid and auto-renewing
- [ ] Database backups working
- [ ] Monitoring and alerting configured
- [ ] Security headers verified
- [ ] Rate limiting tested
- [ ] User data encryption verified

### Regular Maintenance
- [ ] Update dependencies monthly
- [ ] Rotate secrets quarterly
- [ ] Review access logs monthly
- [ ] Test backup restore quarterly
- [ ] Security audit annually

## Reporting Security Issues

If you discover a security vulnerability, please email: security@your-domain.com

- Do not open public GitHub issues for security vulnerabilities
- Provide detailed information about the vulnerability
- Allow reasonable time for fixing before public disclosure

## Additional Resources

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [Next.js Security](https://nextjs.org/docs/advanced-features/security-headers)
- [NextAuth.js Security](https://next-auth.js.org/configuration/options#security)
- [Prisma Security](https://www.prisma.io/docs/concepts/components/prisma-client/working-with-prismaclient/connection-management)
