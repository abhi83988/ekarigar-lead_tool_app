import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, throwError, from } from 'rxjs';
import { catchError, tap, switchMap, map } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { StorageService } from './storage.service';

export interface Lead {
  id: number;
  user_id?: number;
  
  // Support multiple possible field names
  customer_name?: string;
  name?: string;
  lead_name?: string;
  
  customer_phone?: string;
  phone?: string;
  mobile?: string;
  contact?: string;
  
  customer_email?: string;
  email?: string;
  
  location?: string;
  city?: string;
  address?: string;
  
  requirement?: string;
  requirements?: string;
  description?: string;
  details?: string;
  
  status?: string;
  lead_status?: string;
  
  priority?: string;
  
  created_at?: string;
  createdAt?: string;
  created?: string;
  
  updated_at?: string;
  updatedAt?: string;
}


interface LeadsRequest {
  page: number;
  limit: number;
  user_id?: number;
}

interface LeadsResponse {
  status: boolean;
  message?: string;
  leads?: Lead[];  // Optional
  data?: Lead[];    // Alternative location
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
}

@Injectable({
  providedIn: 'root'
})
export class LeadsService {
  private apiUrl = environment.apiUrl;

  constructor(
    private http: HttpClient,
    private storageService: StorageService
  ) {
    console.log('LeadsService initialized with API URL:', this.apiUrl);
  }

  getTodaysLeads(page: number = 1, limit: number = 10, userId?: number): Observable<LeadsResponse> {
    const body: LeadsRequest = {
      page,
      limit
    };

    if (userId) {
      body.user_id = userId;
    }

    const url = `${this.apiUrl}/api/getLeadsByUserId`;
    console.log('🔵 Making API call to:', url);
    console.log('📦 Request body:', JSON.stringify(body));

    return from(this.storageService.get('authToken')).pipe(
      switchMap((token) => {
        console.log('🔑 Token for API call:', token ? `EXISTS (${token.substring(0, 20)}...)` : 'NULL');
        
        if (!token) {
          console.error('❌ NO TOKEN AVAILABLE!');
          return throwError(() => new Error('No authentication token available'));
        }

        const headers = new HttpHeaders({
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        });

        return this.http.post<any>(url, body, { headers }).pipe(
          map((response) => {
            console.log('✅ RAW API Response:', response);
            console.log('🔍 Response keys:', Object.keys(response));
            console.log('🔍 response.leads:', response.leads);
            console.log('🔍 response.data:', response.data);
            
            // Try to find leads in different possible locations
            let leadsArray: Lead[] = [];
            
            if (Array.isArray(response.leads)) {
              leadsArray = response.leads;
              console.log('✅ Found leads in response.leads');
            } else if (Array.isArray(response.data)) {
              leadsArray = response.data;
              console.log('✅ Found leads in response.data');
            } else if (response.result && Array.isArray(response.result)) {
              leadsArray = response.result;
              console.log('✅ Found leads in response.result');
            } else {
              console.warn('⚠️ Could not find leads array in response');
              console.warn('Full response:', JSON.stringify(response));
            }
            
            // Return normalized response
            return {
              status: response.status,
              message: response.message,
              leads: leadsArray,
              total: response.total || leadsArray.length,
              page: response.page || page,
              perPage: response.perPage || limit,
              totalPages: response.totalPages || Math.ceil((response.total || leadsArray.length) / limit)
            };
          }),
          tap((response) => {
            console.log(`📊 Processed response with ${response.leads.length} leads`);
          }),
          catchError((error) => {
            console.error('❌ Error fetching leads:');
            console.error('Status:', error.status);
            console.error('Error:', error.error);
            return throwError(() => error);
          })
        );
      })
    );
  }
}
