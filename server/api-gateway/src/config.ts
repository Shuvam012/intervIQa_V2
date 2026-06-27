import dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: process.env.PORT || 5000,
  services: {
    auth: process.env.AUTH_SERVICE_URL || 'http://localhost:5001',
    resume: process.env.RESUME_SERVICE_URL || 'http://localhost:5002',
    interview: process.env.INTERVIEW_SERVICE_URL || 'http://localhost:5003',
    report: process.env.REPORT_SERVICE_URL || 'http://localhost:5004',
  }
};
