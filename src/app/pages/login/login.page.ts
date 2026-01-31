import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { IonContent, IonLabel, IonInput, IonButton, IonIcon, IonText,
         LoadingController, AlertController } from '@ionic/angular/standalone';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { addIcons } from 'ionicons';
import { eyeOutline, eyeOffOutline } from 'ionicons/icons';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  standalone: true,
  imports: [
    IonContent, 
    IonLabel, 
    IonInput, 
    IonButton, 
    IonIcon, 
    IonText,
    CommonModule, 
    ReactiveFormsModule
  ]
})
export class LoginPage implements OnInit {
  loginForm!: FormGroup;
  showPassword = false;

  constructor(
    private formBuilder: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private loadingController: LoadingController,
    private alertController: AlertController
  ) {
    addIcons({ 'eye-outline': eyeOutline, 'eye-off-outline': eyeOffOutline });
  }

  ngOnInit() {
    // Changed from email to username to match API
    this.loginForm = this.formBuilder.group({
      username: ['', [Validators.required]],
      password: ['', [Validators.required, Validators.minLength(4)]]
    });
  }

  togglePasswordVisibility() {
    this.showPassword = !this.showPassword;
  }

  get username() {
    return this.loginForm.get('username');
  }

  get password() {
    return this.loginForm.get('password');
  }

  async onSubmit() {
    if (this.loginForm.valid) {
      const loading = await this.loadingController.create({
        message: 'Logging in...',
        spinner: 'crescent'
      });
      await loading.present();

      const { username, password } = this.loginForm.value;

      this.authService.login(username, password).subscribe({
        next: async (response) => {
          await loading.dismiss();
          
          if (response.status) {
            // Success - navigate to home
            await this.showAlert('Success', response.message, 'success');
            this.router.navigate(['/home'], { replaceUrl: true });
          } else {
            // API returned status: false
            await this.showAlert('Login Failed', response.message, 'danger');
          }
        },
        error: async (error) => {
          await loading.dismiss();
          
          let errorMessage = 'Unable to login. Please try again.';
          
          if (error.status === 401) {
            errorMessage = 'Invalid username or password.';
          } else if (error.status === 0) {
            errorMessage = 'Network error. Please check your connection.';
          } else if (error.error?.message) {
            errorMessage = error.error.message;
          }
          
          await this.showAlert('Login Failed', errorMessage, 'danger');
        }
      });
    } else {
      await this.showAlert(
        'Validation Error', 
        'Please fill in all required fields correctly.', 
        'warning'
      );
    }
  }

  async showAlert(header: string, message: string, cssClass: string) {
    const alert = await this.alertController.create({
      header,
      message,
      buttons: ['OK'],
      cssClass
    });
    await alert.present();
  }
}
