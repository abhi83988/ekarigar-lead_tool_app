import { HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { from, switchMap, catchError, throwError } from 'rxjs';
import { StorageService } from '../services/storage.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const storageService = inject(StorageService);

  console.log('🔒 Interceptor triggered for:', req.url);

  // Check if this is an API request that needs auth
  if (!req.url.includes('/api/')) {
    console.log('⚠️ Not an API request, skipping auth header');
    return next(req);
  }

  // Get token directly from storage
  return from(storageService.get('authToken')).pipe(
    switchMap((token) => {
      console.log('🔑 Token retrieved:', token ? 'EXISTS (length: ' + token.length + ')' : 'NULL');
      
      if (token) {
        // Clone the request and add the Authorization header
        const clonedReq = req.clone({
          setHeaders: {
            'Authorization': `Bearer ${token}`
          }
        });
        
        console.log('✅ Authorization header added');
        console.log('📤 Request headers:', {
          'Content-Type': clonedReq.headers.get('Content-Type'),
          'Authorization': clonedReq.headers.has('Authorization') ? 'Bearer ***' : 'MISSING'
        });
        
        return next(clonedReq);
      } else {
        console.warn('❌ No token found, proceeding without auth');
        return next(req);
      }
    }),
    catchError((error) => {
      console.error('🔥 Interceptor error:', error);
      return next(req);
    })
  );
};
