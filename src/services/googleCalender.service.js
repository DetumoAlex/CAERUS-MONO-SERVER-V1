// services/googleCalendar.service.js
const { google } = require('googleapis');
const path = require('path');

class GoogleCalendarService {
  constructor() {
    this.auth = null;
    this.calendar = null;
    this.initializeAuth();
  }

  async initializeAuth() {
    try {
      // Check if credentials exist
      const keyFilePath = process.env.GOOGLE_SERVICE_ACCOUNT_KEY_FILE || 
                         path.join(process.cwd(), 'google-calendar-service-account.json');

      // Check if file exists before trying to use it
      const fs = require('fs');
      if (!fs.existsSync(keyFilePath)) {
        console.warn('⚠️ Google Calendar service account file not found at:', keyFilePath);
        console.warn('💡 Calendar integration will be disabled. To enable:');
        console.warn('   1. Download service account JSON from Google Cloud Console');
        console.warn('   2. Save it as google-calendar-service-account.json in project root');
        console.warn('   3. Or set GOOGLE_SERVICE_ACCOUNT_KEY_FILE environment variable');
        return;
      }

      this.auth = new google.auth.GoogleAuth({
        keyFile: keyFilePath,
        scopes: ['https://www.googleapis.com/auth/calendar'],
      });

      this.calendar = google.calendar({ version: 'v3', auth: this.auth });
      console.log('✅ Google Calendar service initialized successfully');
      
    } catch (error) {
      console.warn('⚠️ Google Calendar service not initialized:', error.message);
      console.warn('📅 Calendar integration will be disabled');
    }
  }

  async isAvailable() {
    return this.auth && this.calendar;
  }

  /**
   * Add event to Google Calendar
   */
  async addEventToGoogleCalendar({ fullname, email, phone, date, time, appointmentType = 'consultation' }) {
  try {
    if (!await this.isAvailable()) {
      throw new Error('Google Calendar service not available');
    }

    const authClient = await this.auth.getClient();
    const calendarId = process.env.GOOGLE_CALENDAR_ID || 'primary';

    // ✅ FIXED: Parse date and time correctly
    const [hours, minutes] = time.split(':');
    const dateString = typeof date === 'string' ? date : date.toISOString().split('T')[0];
    
    // Construct proper datetime: YYYY-MM-DDTHH:MM:SS
    const eventStart = new Date(`${dateString}T${hours.padStart(2, '0')}:${minutes.padStart(2, '0')}:00`);
    
    const eventEnd = new Date(eventStart);
    eventEnd.setMinutes(eventEnd.getMinutes() + 30);

    console.log('🕐 Creating event:', {
      input: { date, time },
      eventStart: eventStart.toISOString(),
      eventEnd: eventEnd.toISOString(),
      calendarId
    });

    const event = {
      summary: `${appointmentType.charAt(0).toUpperCase() + appointmentType.slice(1)} - ${fullname}`,
      description: `
Cearus Real Estate Appointment
Client: ${fullname}
Phone: ${phone}
Email: ${email}
Type: ${appointmentType}

Please arrive 5 minutes early.
      `.trim(),
      start: {
        dateTime: eventStart.toISOString(),
        timeZone: process.env.TIMEZONE || 'Africa/Lagos'
      },
      end: {
        dateTime: eventEnd.toISOString(),
        timeZone: process.env.TIMEZONE || 'Africa/Lagos'
      },
      reminders: {
        useDefault: false,
        overrides: [
          { method: 'popup', minutes: 60 },
          { method: 'popup', minutes: 15 },
        ]
      },
      colorId: '2',
    };

    const response = await this.calendar.events.insert({
      auth: authClient,
      calendarId,
      resource: event,
    });

    console.log(`✅ Google Calendar event created: ${response.data.id}`);
    console.log(`📅 View at: ${response.data.htmlLink}`);
    
    return response.data;

  } catch (error) {
    console.error('❌ Failed to add event to Google Calendar:', error.message);
    
    if (process.env.GOOGLE_CALENDAR_REQUIRED === 'true') {
      throw error;
    }
    
    return { id: null, warning: 'Calendar integration failed' };
  }
}

  /**
   * Update event in Google Calendar
   */
  async updateEventInGoogleCalendar(eventId, { fullname, email, phone, date, time, appointmentType = 'consultation' }) {
  try {
    if (!await this.isAvailable() || !eventId) {
      console.warn('Google Calendar service not available or no event ID provided');
      return { success: false, warning: 'Calendar update skipped' };
    }

    const authClient = await this.auth.getClient();
    const calendarId = process.env.GOOGLE_CALENDAR_ID || 'primary';

    // ✅ FIXED: Parse date and time correctly
    const [hours, minutes] = time.split(':');
    
    // Create date in ISO format to avoid timezone issues
    const dateString = typeof date === 'string' ? date : date.toISOString().split('T')[0];
    
    // Construct proper datetime string: YYYY-MM-DDTHH:MM:SS
    const eventStart = new Date(`${dateString}T${hours.padStart(2, '0')}:${minutes.padStart(2, '0')}:00`);
    
    const eventEnd = new Date(eventStart);
    eventEnd.setMinutes(eventEnd.getMinutes() + 30);

    console.log('🕐 Event times:', {
      input: { date, time },
      eventStart: eventStart.toISOString(),
      eventEnd: eventEnd.toISOString()
    });

    const eventUpdate = {
      summary: `${appointmentType.charAt(0).toUpperCase() + appointmentType.slice(1)} - ${fullname}`,
      description: `
Cearus Real Estate Appointment (Updated)
Client: ${fullname}
Phone: ${phone}
Email: ${email}
Type: ${appointmentType}

Please arrive 5 minutes early.
      `.trim(),
      start: {
        dateTime: eventStart.toISOString(),
        timeZone: process.env.TIMEZONE || 'America/New_York'
      },
      end: {
        dateTime: eventEnd.toISOString(),
        timeZone: process.env.TIMEZONE || 'America/New_York'
      },
    };

    const response = await this.calendar.events.update({
      auth: authClient,
      calendarId,
      eventId,
      resource: eventUpdate,
    });

    console.log(`✅ Google Calendar event updated: ${eventId}`);
    return response.data;

  } catch (error) {
    console.error('❌ Failed to update Google Calendar event:', error.message);
    
    if (process.env.GOOGLE_CALENDAR_REQUIRED === 'true') {
      throw error;
    }
    
    return { success: false, warning: 'Calendar update failed' };
  }
}

  /**
   * Delete event from Google Calendar
   */
  async deleteEventFromGoogleCalendar(eventId) {
    try {
      if (!await this.isAvailable() || !eventId) {
        console.warn('Google Calendar service not available or no event ID provided');
        return { success: false, warning: 'Calendar deletion skipped' };
      }

      const authClient = await this.auth.getClient();
      const calendarId = process.env.GOOGLE_CALENDAR_ID || 'primary';

      await this.calendar.events.delete({
        auth: authClient,
        calendarId,
        eventId,
        // Remove sendUpdates to avoid email notifications
        // sendUpdates: 'all'
      });

      console.log(`✅ Google Calendar event deleted: ${eventId}`);
      return { success: true };

    } catch (error) {
      console.error('❌ Failed to delete Google Calendar event:', error.message);
      
      // Don't throw error - allow appointment cancellation without calendar
      if (error.code === 404) {
        console.warn('Event not found in calendar, may have been already deleted');
        return { success: true, warning: 'Event not found in calendar' };
      }
      
      if (process.env.GOOGLE_CALENDAR_REQUIRED === 'true') {
        throw error;
      }
      
      return { success: false, warning: 'Calendar deletion failed' };
    }
  }

  /**
   * Get calendar availability for a specific date
   */
  async getCalendarAvailability(date) {
  try {
    // ✅ Validate date format
    const inputDate = new Date(date);
    if (isNaN(inputDate.getTime())) {
      throw new Error('Invalid date format. Please provide a valid date.');
    }
    
    // ✅ Validate date is not in the past
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    inputDate.setHours(0, 0, 0, 0);
    
    if (inputDate < today) {
      throw new Error('Cannot check availability for past dates. Please select today or a future date.');
    }

    if (!await this.isAvailable()) {
      return { available: true, warning: 'Calendar check unavailable' };
    }

    const authClient = await this.auth.getClient();
    const calendarId = process.env.GOOGLE_CALENDAR_ID || 'primary';
  
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    const response = await this.calendar.events.list({
      auth: authClient,
      calendarId,
      timeMin: startOfDay.toISOString(),
      timeMax: endOfDay.toISOString(),
      singleEvents: true,
      orderBy: 'startTime'
    });

    return {
      available: true,
      date: inputDate.toISOString().split('T')[0],
      events: response.data.items || []
    };

  } catch (error) {
    console.error('❌ Failed to check calendar availability:', error.message);
    
    // Re-throw validation errors to be caught by route handler
    if (error.message.includes('past dates') || error.message.includes('Invalid date')) {
      throw error;
    }
    
    return { available: true, warning: 'Calendar check failed' };
  }
}
}

// Create singleton instance
const googleCalendarService = new GoogleCalendarService();

module.exports = {
  addEventToGoogleCalendar: (data) => googleCalendarService.addEventToGoogleCalendar(data),
  deleteEventFromGoogleCalendar: (eventId) => googleCalendarService.deleteEventFromGoogleCalendar(eventId),
  updateEventInGoogleCalendar: (eventId, data) => googleCalendarService.updateEventInGoogleCalendar(eventId, data),
  getCalendarAvailability: (date) => googleCalendarService.getCalendarAvailability(date),
};