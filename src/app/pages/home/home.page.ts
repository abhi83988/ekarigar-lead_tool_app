import { Component, OnInit, ViewChild, ChangeDetectorRef } from '@angular/core';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonButtons,
  IonMenuButton, IonIcon, IonRefresher,
  IonRefresherContent, IonInfiniteScroll, IonInfiniteScrollContent,
  IonSpinner, MenuController, RefresherCustomEvent,
  InfiniteScrollCustomEvent, AlertController
} from '@ionic/angular/standalone';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../services/auth.service';
import { FcmService } from '../../services/fcm.service';
import { ToastController } from '@ionic/angular/standalone';
import { LeadsService, Lead } from '../../services/leads.service';
import { addIcons } from 'ionicons';
import {
  notificationsOutline,
  personCircle,
  locationOutline,
  callOutline,
  chatbubbleOutline,
  add,
  refreshOutline,
  documentTextOutline,
  arrowDownOutline
} from 'ionicons/icons';

@Component({
  selector: 'app-home',
  templateUrl: './home.page.html',
  styleUrls: ['./home.page.scss'],
  standalone: true,
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonButtons,
    IonMenuButton,
    IonIcon,
    IonRefresher,
    IonRefresherContent,
    IonInfiniteScroll,
    IonInfiniteScrollContent,
    IonSpinner,
    CommonModule
  ]
})
export class HomePage implements OnInit {
  @ViewChild(IonInfiniteScroll) infiniteScroll!: IonInfiniteScroll;

  userName = '';
  userId: number | null = null;
  leads: Lead[] = [];

  // NEW - grouped structure and order
  groupedLeads: { [key: string]: Lead[] } = {};
  uniqueUsers: string[] = [];

  // Pagination properties
  currentPage = 1;
  pageLimit = 10;
  totalLeads = 0;
  totalPages = 0;
  isLoading = false;
  hasMoreData = true;
  errorMessage: string = '';

  constructor(
    private menuController: MenuController,
    private authService: AuthService,
    private leadsService: LeadsService,
    private alertController: AlertController,
     private fcmService: FcmService, 
    private toastController: ToastController, 
    private cdr: ChangeDetectorRef
  ) {
    this.registerIcons();
  }

  registerIcons() {
    addIcons({
      // 'notifications-outline': notificationsOutline,
      'person-circle': personCircle,
      'location-outline': locationOutline,
      'call-outline': callOutline,
      'chatbubble-outline': chatbubbleOutline,
      'add': add,
      'refresh-outline': refreshOutline,
      'document-text-outline': documentTextOutline,
      'arrow-down-outline': arrowDownOutline
    });
  }

  
  async ngOnInit() {
    console.log('🏠 HomePage initialized');
    await this.loadUserData();
    await this.loadLeads(true);
    
    
    this.listenForNewLeads();
  }
  private listenForNewLeads() {
    this.fcmService.newLead$.subscribe(async (leadData) => {
      if (leadData) {
        console.log('🆕 New lead notification received:', leadData);
        
      
        await this.showNewLeadToast(leadData);
        
      
        this.currentPage = 1;
        await this.loadLeads(true);
      }
    });
  }
  private async showNewLeadToast(leadData: any) {
    const toast = await this.toastController.create({
      message: `🎉 New Lead: ${leadData.lead_name || 'New Customer'}`,
      duration: 3000,
      position: 'top',
      color: 'success',
      buttons: [
        {
          text: 'View',
          handler: () => {
            // Navigate to lead detail or refresh
            this.currentPage = 1;
            this.loadLeads(true);
          }
        }
      ]
    });
    await toast.present();
  }

  async loadUserData() {
    const userData = await this.authService.getUserData();
    if (userData) {
      this.userName = userData.username || 'User';
      this.userId = userData.id;
      console.log('👤 Logged in user:', userData);
    }
  }

  async loadLeads(isFirstLoad: boolean = false) {
    if (this.isLoading) {
      console.log('⏸️ Already loading, skipping...');
      return;
    }

    console.log(`📥 Loading leads - Page: ${this.currentPage}, Limit: ${this.pageLimit}`);
    this.isLoading = true;
    this.errorMessage = '';

    this.leadsService.getTodaysLeads(this.currentPage, this.pageLimit).subscribe({
      next: (response) => {
        console.log('📬 FULL API Response:', response);
        this.isLoading = false;

        if (response.status && response.leads && Array.isArray(response.leads)) {
          const newLeads = response.leads;
          console.log(`✅ Successfully loaded ${newLeads.length} leads`);
          console.log('🔍 Sample lead data:', newLeads[0]);

          if (isFirstLoad) {
            this.leads = [...newLeads];
            console.log('🔄 Replaced leads array with new reference');
          } else {
            this.leads = [...this.leads, ...newLeads];
            console.log('➕ Created new array with appended leads');
          }

          console.log('🔍 this.leads.length after assignment:', this.leads.length);

          this.totalLeads = response.total;
          this.totalPages = response.totalPages;
          this.hasMoreData = this.currentPage < this.totalPages;

          // Build grouped structure after leads assigned
          this.buildGroupedLeads(); 

          this.cdr.detectChanges();
          console.log('🔄 Change detection triggered');

          console.log(`📊 Total: ${this.totalLeads}, Page: ${this.currentPage}/${this.totalPages}`);
        } else {
          console.warn('⚠️ No leads in response');
          this.hasMoreData = false;
          this.errorMessage = 'No leads found';
          this.cdr.detectChanges();
        }
      },
      error: async (error) => {
        console.error('💥 Error loading leads:', error);
        this.isLoading = false;
        this.hasMoreData = false;
        this.errorMessage = error.message || 'Failed to load leads';
        this.cdr.detectChanges();
        await this.showErrorAlert(error);
      }
    });
  }

 
  // ============ HELPER METHODS FOR FIELD MAPPING ============

  /**
   * Get customer name - API uses 'name' field
   */
  getCustomerName(lead: Lead): string {
    return (lead as any).name || 'Unknown';
    // return (lead as any).lead_name || 'Unknown';
  }

 
  getCustomerPhone(lead: Lead): string | undefined {
    return (lead as any).mobile;
    //  return (lead as any).phone;
  }

  
  getLocation(lead: Lead): string {
    return (lead as any).city || 'Unknown';
  }

  
  getRequirement(lead: Lead): string {
    return (lead as any).service || 'No service specified';
    // return (lead as any).requirement || 'No service specified';
  }

 
  getLeadStatus(lead: Lead): string {
    return (lead as any).status || 'New Lead';
  }

  getLeadAssigned_To(lead: Lead): string {
    return (lead as any).assigned_to || 'Not Mentioned';
  }


     getCreatedDate(lead: Lead): string {
    const rawDate =
      (lead as any).created_at ||
      (lead as any).createdAt ||
      (lead as any).created;
  
    if (!rawDate) return ''; // no date available
  
    const date = new Date(rawDate);
  
    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    }) + ' ' + date.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  // getCreatedDate(lead: Lead): string {
  //   return (lead as any).created_at ||
  //     (lead as any).createdAt ||
  //     (lead as any).created ||
  //     '';
  // }

  // ============ END HELPER METHODS ============

  
  private buildGroupedLeads() {
    // Reset
    this.groupedLeads = {};
    this.uniqueUsers = [];

    try {
      this.groupedLeads = this.leads.reduce((group: { [key: string]: Lead[] }, lead: Lead) => {
        const user = this.getLeadAssigned_To(lead) || 'Not Mentioned';
        if (!group[user]) group[user] = [];
        group[user].push(lead);
        return group;
      }, {});

      // preserve order - use Object.keys
      this.uniqueUsers = Object.keys(this.groupedLeads);
    } catch (e) {
      console.error('Error while grouping leads', e);
      this.groupedLeads = {};
      this.uniqueUsers = [];
    }
  }

  async showErrorAlert(error: any) {
    let message = 'Unable to load leads. Please try again.';

    if (error.status === 401) {
      message = 'Session expired. Please login again.';
    } else if (error.status === 0) {
      message = 'Network error. Check your connection.';
    }

    const alert = await this.alertController.create({
      header: 'Error',
      message: message,
      buttons: ['OK']
    });

    await alert.present();
  }

  async handleRefresh(event: RefresherCustomEvent) {
    console.log('🔄 Refreshing...');
    this.currentPage = 1;
    this.hasMoreData = true;
    await this.loadLeads(true);
    event.target.complete();
  }

  async loadMoreLeads(event: InfiniteScrollCustomEvent) {
    if (!this.hasMoreData || this.isLoading) {
      event.target.complete();
      return;
    }

    this.currentPage++;
    await this.loadLeads(false);
    event.target.complete();

    if (!this.hasMoreData) {
      event.target.disabled = true;
    }
  }

  trackByLeadId(index: number, lead: Lead): number {
    return lead.id;
  }

  openMenu() {
    this.menuController.open('main-menu');
  }

  getFormattedDate() {
    const date = new Date(Date.now());
    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    }) + ' ' + date.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit'
    });
  }


  callLead(lead: Lead) {
    const phone = this.getCustomerPhone(lead);
    const name = this.getCustomerName(lead);
    console.log('📞 Calling:', name, phone);
    if (phone) {
      window.open(`tel:${phone}`, '_system');
    }
  }

  sendMessage(lead: Lead) {
    const phone = this.getCustomerPhone(lead);
    const name = this.getCustomerName(lead);
    console.log('💬 Opening WhatsApp for:', name, phone);

    if (phone) {
      // Remove any spaces, dashes, or special characters from phone number
      const cleanPhone = phone.replace(/[^\d+]/g, '');

      // Optional: Add a pre-filled message
      const message = encodeURIComponent(`Hi ${name}, I'm reaching out regarding your inquiry.`);

      // WhatsApp API URL - use wa.me for universal compatibility
      const whatsappUrl = `https://wa.me/${cleanPhone}?text=${message}`;

      // Open WhatsApp in system browser/app
      window.open(whatsappUrl, '_system');
    }
  }


  getStatusColor(status: string): string {
    if (!status) return 'medium';
    const statusLower = status.toLowerCase();

    switch (statusLower) {
      case 'cold':
      case 'new':
        return 'success';
      case 'warm':
      case 'contacted':
        return 'warning';
      case 'hot':
      case 'interested':
        return 'danger';
      case 'converted':
        return 'primary';
      default:
        return 'medium';
    }
  }

  getStatusText(status: string): string {
    return status || 'New Lead';
  }

  getRelativeTime(dateString: string): string {
    if (!dateString) return 'Unknown';

    try {
      const date = new Date(dateString);
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMs / 3600000);
      const diffDays = Math.floor(diffMs / 86400000);

      if (diffMins < 1) return 'Just now';
      if (diffMins < 60) return `${diffMins} min${diffMins > 1 ? 's' : ''} ago`;
      if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
      if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;

      return date.toLocaleDateString();
    } catch (e) {
      return 'Unknown';
    }
  }
  
  /**
 * Get first letter of customer name for avatar
 */
  getCustomerInitial(lead: Lead): string {
    const name = this.getCustomerName(lead);
    return name ? name.charAt(0).toUpperCase() : '?';
  }


  async debugApiCall() {
    console.log('============ DEBUG ============');
    console.log('leads:', this.leads);
    console.log('leads.length:', this.leads.length);
    console.log('First lead full data:', this.leads[0]);
    console.log('First lead keys:', this.leads[0] ? Object.keys(this.leads[0]) : 'No leads');
    console.log('isLoading:', this.isLoading);
    console.log('totalLeads:', this.totalLeads);

    this.currentPage = 1;
    this.leads = [];
    await this.loadLeads(true);
    console.log('============ END DEBUG ============');
  }
}
