/**
 * SERVICIO DE EMAIL - Nodemailer
 * Manejo del envío de correos electrónicos
 */

import nodemailer from 'nodemailer';

interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export class EmailService {
  private transporter: nodemailer.Transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST || 'smtp.zoho.com',
      port: parseInt(process.env.EMAIL_PORT || '465'),
      secure: process.env.EMAIL_SECURE === 'true',
      auth: {
        user: process.env.EMAIL_USER || 'contacto@agentesia.cloud',
        pass: process.env.EMAIL_PASS || 'Emma#9396',
      },
    });
  }

  /**
   * Enviar correo electrónico
   */
  async sendEmail(options: EmailOptions): Promise<void> {
    try {
      const mailOptions = {
        from: process.env.EMAIL_FROM || 'contacto@agentesia.cloud',
        to: options.to,
        subject: options.subject,
        html: options.html,
        text: options.text || '',
      };

      const info = await this.transporter.sendMail(mailOptions);
      console.log('✅ Email enviado:', info.messageId);
    } catch (error) {
      console.error('❌ Error al enviar email:', error);
      throw new Error('Error al enviar correo electrónico');
    }
  }

  /**
   * Enviar correo de recuperación de contraseña
   */
  async sendPasswordResetEmail(email: string, resetToken: string): Promise<void> {
    const resetUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'https://nomina.agentesia.cloud'}/reset-password?token=${resetToken}`;

    const html = `
      <!DOCTYPE html>
      <html lang="es">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Recuperación de Contraseña - Nómina Colombia AI</title>
        <style>
          body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { text-align: center; margin-bottom: 30px; }
          .logo { color: #2563eb; font-size: 24px; font-weight: bold; }
          .content { background: #f8fafc; padding: 30px; border-radius: 10px; text-align: center; }
          .button {
            background: #2563eb;
            color: white;
            padding: 12px 30px;
            text-decoration: none;
            border-radius: 5px;
            display: inline-block;
            margin: 20px 0;
          }
          .footer { text-align: center; margin-top: 30px; font-size: 12px; color: #666; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1 class="logo">Nómina Colombia AI</h1>
          </div>

          <div class="content">
            <h2>Recuperación de Contraseña</h2>
            <p>Hemos recibido una solicitud para restablecer tu contraseña.</p>
            <p>Si no solicitaste este cambio, puedes ignorar este correo.</p>

            <a href="${resetUrl}" class="button">Restablecer Contraseña</a>

            <p>Este enlace expirará en 1 hora por seguridad.</p>

            <p>Si el botón no funciona, copia y pega este enlace en tu navegador:</p>
            <p style="word-break: break-all; font-size: 12px; color: #666;">${resetUrl}</p>
          </div>

          <div class="footer">
            <p>&copy; 2025 Nómina Colombia AI Platform</p>
            <p>Tecnología y precisión para tu negocio</p>
          </div>
        </div>
      </body>
      </html>
    `;

    await this.sendEmail({
      to: email,
      subject: 'Recuperación de Contraseña - Nómina Colombia AI',
      html,
      text: `Recuperación de Contraseña - Nómina Colombia AI\n\nHemos recibido una solicitud para restablecer tu contraseña.\n\nUsa este enlace para restablecer tu contraseña: ${resetUrl}\n\nEste enlace expirará en 1 hora por seguridad.\n\nSi no solicitaste este cambio, puedes ignorar este correo.\n\n© 2025 Nómina Colombia AI Platform`
    });
  }

  /**
   * Enviar correo de bienvenida
   */
  async sendWelcomeEmail(email: string, nombre: string): Promise<void> {
    const html = `
      <!DOCTYPE html>
      <html lang="es">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Bienvenido a Nómina Colombia AI</title>
        <style>
          body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { text-align: center; margin-bottom: 30px; }
          .logo { color: #2563eb; font-size: 24px; font-weight: bold; }
          .content { background: #f8fafc; padding: 30px; border-radius: 10px; }
          .footer { text-align: center; margin-top: 30px; font-size: 12px; color: #666; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1 class="logo">Nómina Colombia AI</h1>
          </div>

          <div class="content">
            <h2>¡Bienvenido, ${nombre}!</h2>
            <p>Tu cuenta ha sido creada exitosamente en nuestro sistema de nómina.</p>
            <p>Ahora puedes acceder a todas las funcionalidades de nuestra plataforma:</p>
            <ul>
              <li>Cálculo automático de nómina</li>
              <li>Gestión de empleados</li>
              <li>Reportes y estadísticas</li>
              <li>Cumplimiento legal colombiano</li>
            </ul>

            <p>Para iniciar sesión, visita: <a href="${process.env.NEXT_PUBLIC_APP_URL || 'https://nomina.agentesia.cloud'}/login">${process.env.NEXT_PUBLIC_APP_URL || 'https://nomina.agentesia.cloud'}/login</a></p>

            <p>Si tienes alguna pregunta, no dudes en contactarnos.</p>
          </div>

          <div class="footer">
            <p>&copy; 2025 Nómina Colombia AI Platform</p>
            <p>Tecnología y precisión para tu negocio</p>
          </div>
        </div>
      </body>
      </html>
    `;

    await this.sendEmail({
      to: email,
      subject: '¡Bienvenido a Nómina Colombia AI!',
      html,
      text: `¡Bienvenido a Nómina Colombia AI!\n\nHola ${nombre},\n\nTu cuenta ha sido creada exitosamente en nuestro sistema de nómina.\n\nAhora puedes acceder a todas las funcionalidades de nuestra plataforma:\n• Cálculo automático de nómina\n• Gestión de empleados\n• Reportes y estadísticas\n• Cumplimiento legal colombiano\n\nPara iniciar sesión, visita: ${process.env.NEXT_PUBLIC_APP_URL || 'https://nomina.agentesia.cloud'}/login\n\nSi tienes alguna pregunta, no dudes en contactarnos.\n\n© 2025 Nómina Colombia AI Platform`
    });
  }

  /**
   * Verificar conexión con el servidor de email
   */
  async verifyConnection(): Promise<boolean> {
    try {
      await this.transporter.verify();
      console.log('✅ Conexión con servidor de email verificada');
      return true;
    } catch (error) {
      console.error('❌ Error al verificar conexión con servidor de email:', error);
      return false;
    }
  }
}

// Exportar instancia única del servicio
export const emailService = new EmailService();