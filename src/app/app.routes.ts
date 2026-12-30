import {Routes} from '@angular/router';
import {PlantCreateComponent} from './plants/components/plant-create/plant-create.component';
import {BackendComponent} from './backend/backend.component';
import {HomeComponent} from './home/home.component';
import {PlantTableComponent} from './plants/components/plant-table/plant-table.component';
import {PlantHomeComponent} from './plants/components/plant-home/plant-home.component';
import {PlantLayoutComponent} from './plants/components/plant-layout/plant-layout.component';
import {PlantEditComponent} from './plants/components/plant-edit/plant-edit.component';
import {PlantGalleryComponent} from './plants/components/plant-gallery/plant-gallery.component';
import {PlantViewComponent} from './plants/components/plant-view/plant-view.component';
import {AddWordComponent} from './vocabulary/components/add-word/add-word.component';
import {VocabularyListComponent} from './vocabulary/components/vocabulary-list/vocabulary-list.component';
import {VocabularyHomeComponent} from './vocabulary/components/vocabulary-home/vocabulary-home.component';
import {MentalArithmeticRootComponent} from './mental-arithmetic/components/arithmetic-root/mental-arithmetic-root.component';
import {MentalArithmeticMainComponent} from './mental-arithmetic/components/arithmetic-main/mental-arithmetic-main.component';
import {ArithmeticSettingsComponent} from './mental-arithmetic/components/arithmetic-settings/arithmetic-settings.component';
import {ArithmeticSessionComponent} from './mental-arithmetic/components/arithmetic-session/arithmetic-session.component';
import {ArithmeticListComponent} from './mental-arithmetic/components/arithmetic-list/arithmetic-list.component';
import {ExportsComponent} from './exports/exports.component';
import {ExportsFilesComponent} from './exports/exports-files.component';
import {ExportsBackupsComponent} from './exports/exports-backups.component';
import {ItNewsLayoutComponent} from './it-news/components/it-news-layout/it-news-layout.component';
import {ArticleListComponent} from './it-news/components/article-list/article-list.component';
import {FeedConfigComponent} from './it-news/components/feed-config/feed-config.component';
import {TouchLayoutComponent} from './touch/components/touch-layout/touch-layout.component';
import {TouchDashboardComponent} from './touch/components/touch-dashboard/touch-dashboard.component';
import {TouchAlertsComponent} from './touch/components/touch-alerts/touch-alerts.component';
import {TouchReportComponent} from './touch/components/touch-report/touch-report.component';
import {TouchForecastComponent} from './touch/components/touch-forecast/touch-forecast.component';
import {GroceryLayoutComponent} from './grocery/components/grocery-layout/grocery-layout.component';
import {GroceryHomeComponent} from './grocery/components/grocery-home/grocery-home.component';
import {ReceiptUploadComponent} from './grocery/components/receipt-upload/receipt-upload.component';
import {ReceiptListComponent} from './grocery/components/receipt-list/receipt-list.component';
import {ReceiptItemsComponent} from './grocery/components/receipt-items/receipt-items.component';
import {PriceTrendsListComponent} from './grocery/components/price-trends-list/price-trends-list.component';
import {ArticleGroupManagementComponent} from './grocery/components/article-group-management/article-group-management.component';
import {CategoryManagementComponent} from './grocery/components/category-management/category-management.component';
import {MatchingSuggestionsComponent} from './grocery/components/matching-suggestions/matching-suggestions.component';
import {GroceryMoreComponent} from './grocery/components/grocery-more/grocery-more.component';
import {NutritionLayoutComponent} from './nutrition/components/nutrition-layout/nutrition-layout.component';
import {NutritionHomeComponent} from './nutrition/components/nutrition-home/nutrition-home.component';
import {NutritionWeightComponent} from './nutrition/components/nutrition-weight/nutrition-weight.component';
import {NutritionProfileComponent} from './nutrition/components/nutrition-profile/nutrition-profile.component';
import {NutritionFoodsComponent} from './nutrition/components/nutrition-foods/nutrition-foods.component';
import {NutritionDayComponent} from './nutrition/components/nutrition-day/nutrition-day.component';
import {NutritionCanteenComponent} from './nutrition/components/nutrition-canteen/nutrition-canteen.component';
import {NutritionDashboardComponent} from './nutrition/components/nutrition-dashboard/nutrition-dashboard.component';
import {NutritionMealsComponent} from './nutrition/components/nutrition-meals/nutrition-meals.component';
import {NutritionMealPlanComponent} from './nutrition/components/nutrition-meal-plan/nutrition-meal-plan.component';
import {NutritionRatiosComponent} from './nutrition/components/nutrition-ratios/nutrition-ratios.component';
import {NutritionExcludedDaysComponent} from './nutrition/components/nutrition-excluded-days/nutrition-excluded-days.component';

export const routes: Routes = [
  {path: '', component: HomeComponent},
  {path: 'account', component: BackendComponent},
  {
    path: 'exports',
    children: [
      {path: '', component: ExportsComponent},
      {path: 'files', component: ExportsFilesComponent},
      {path: 'backups', component: ExportsBackupsComponent}
    ]
  },
  {
    path: 'vocabulary',
    component: VocabularyHomeComponent,
    children: [
      {path: 'add', component: AddWordComponent},
      {path: 'add/:id', component: AddWordComponent},
      {path: 'list', component: VocabularyListComponent}
    ]
  },
  {
    path: 'plant-root',
    component: PlantLayoutComponent,
    children: [
      {path: '', component: PlantHomeComponent, data: {home: '/'}},
      {path: 'create', component: PlantCreateComponent, data: {home: '/plant-root'}},
      {path: 'management', component: PlantTableComponent, data: {home: '/plant-root'}},
      {path: 'gallery', component: PlantGalleryComponent, data: {home: '/plant-root'}},
      {path: 'edit/:id', component: PlantEditComponent, data: {home: '/plant-root'}},
      {path: 'view/:id', component: PlantViewComponent, data: {home: '/plant-root'}}
    ]
  },
  {
    path: 'mental-arithmetic',
    component: MentalArithmeticRootComponent,
    children: [
      {path: '', component: MentalArithmeticMainComponent, data: {home: '/'}},
      {path: 'main', component: MentalArithmeticMainComponent, data: {home: '/mental-arithmetic'}},
      {path: 'settings', component: ArithmeticSettingsComponent, data: {home: '/mental-arithmetic'}},
      {path: 'session', component: ArithmeticSessionComponent, data: {home: '/mental-arithmetic'}},
      {path: 'arithmetic-list', component: ArithmeticListComponent, data: {home: '/mental-arithmetic'}}
    ]
  },
  {
    path: 'it-news',
    component: ItNewsLayoutComponent,
    children: [
      {path: '', component: ArticleListComponent, data: {home: '/'}},
      {path: 'feeds', component: FeedConfigComponent, data: {home: '/it-news'}}
    ]
  },
  {path: 'touch/report', component: TouchReportComponent},
  {
    path: 'touch',
    component: TouchLayoutComponent,
    children: [
      {path: '', component: TouchDashboardComponent, data: {home: '/touch'}},
      {path: 'forecast', component: TouchForecastComponent, data: {home: '/touch'}},
      {path: 'alerts', component: TouchAlertsComponent, data: {home: '/touch'}}
    ]
  },
  {
    path: 'grocery',
    component: GroceryLayoutComponent,
    children: [
      {path: '', component: GroceryHomeComponent, data: {home: '/'}},
      {path: 'upload', component: ReceiptUploadComponent, data: {home: '/grocery'}},
      {path: 'receipts', component: ReceiptListComponent, data: {home: '/grocery'}},
      {path: 'receipts/:id/items', component: ReceiptItemsComponent, data: {home: '/grocery/receipts'}},
      {path: 'price-trends', component: PriceTrendsListComponent, data: {home: '/grocery'}},
      {path: 'articles', component: ArticleGroupManagementComponent, data: {home: '/grocery'}},
      {path: 'categories', component: CategoryManagementComponent, data: {home: '/grocery'}},
      {path: 'matching', component: MatchingSuggestionsComponent, data: {home: '/grocery'}},
      {path: 'more', component: GroceryMoreComponent, data: {home: '/grocery'}}
    ]
  },
  {
    path: 'nutrition',
    component: NutritionLayoutComponent,
    children: [
      {path: '', component: NutritionHomeComponent, data: {home: '/'}},
      {path: 'dashboard', component: NutritionDashboardComponent, data: {home: '/nutrition'}},
      {path: 'day', component: NutritionDayComponent, data: {home: '/nutrition'}},
      {path: 'canteen', component: NutritionCanteenComponent, data: {home: '/nutrition'}},
      {path: 'weight', component: NutritionWeightComponent, data: {home: '/nutrition'}},
      {path: 'ratios', component: NutritionRatiosComponent, data: {home: '/nutrition'}},
      {path: 'excluded-days', component: NutritionExcludedDaysComponent, data: {home: '/nutrition'}},
      {path: 'foods', component: NutritionFoodsComponent, data: {home: '/nutrition'}},
      {path: 'meals', component: NutritionMealsComponent, data: {home: '/nutrition'}},
      {path: 'meal-plan', component: NutritionMealPlanComponent, data: {home: '/nutrition'}},
      {path: 'profile', component: NutritionProfileComponent, data: {home: '/nutrition'}}
    ]
  }
];
