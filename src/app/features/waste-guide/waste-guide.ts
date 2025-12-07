import { Component, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { debounceTime, distinctUntilChanged, Subject } from 'rxjs';

interface WasteItem {
  name: string;
  type: string;
  instructions: string;
  tips: string;
  icon: string;
}

// --- LOCAL DATA MIGRATED FROM SERVER.JS ---
const WASTE_DATA: WasteItem[] = [
    // --- 1. BAGUIO PRODUCE & ORGANIC (NABUBULOK) ---
    { name: 'Pine Needles (Dahon ng Pine Tree)', type: 'Compost', icon: 'fas fa-tree', instructions: 'Baguio has lots of these! Do not burn. Add to compost or use as garden mulch (acidic mulch).', tips: 'Dry pine needles make excellent fire starters for fireplaces during cold nights.' },
    { name: 'Strawberry Tops/Trimmings', type: 'Compost', icon: 'fas fa-carrot', instructions: 'Biodegradable. Place in your green bin or compost pit.', tips: 'If you have a worm bin (vermicast), they love sweet fruit scraps.' },
    { name: 'Sayote Peelings', type: 'Compost', icon: 'fas fa-leaf', instructions: 'Standard organic waste. Mix with "browns" (dried leaves) in compost to prevent smell.', tips: 'Sayote is a staple here; compost the skins to reduce wet waste weight.' },
    { name: 'Vegetable Trimmings (Cabbage/Wombok)', type: 'Compost', icon: 'fas fa-seedling', instructions: 'Outer leaves of leafy greens go to the "Nabubulok" bin.', tips: 'Chop them smaller to help them break down faster in the cool Baguio weather.' },
    { name: 'Corn Cobs (Mais)', type: 'Compost', icon: 'fas fa-pepper-hot', instructions: 'Compostable, but takes a long time. Chop into pucks if possible.', tips: 'Dried cobs can also be used as kindling for woodstoves.' },
    { name: 'Cut Flowers (Panagbenga Waste)', type: 'Compost', icon: 'fas fa-fan', instructions: 'Wilted flowers go to compost. Remove any wire, plastic ribbon, or floral foam first.', tips: 'Floral foam is NOT biodegradable; trash that part.' },
    { name: 'Coffee Grounds (Benguet Brew)', type: 'Compost', icon: 'fas fa-mug-hot', instructions: 'Excellent fertilizer. Mix into soil or compost.', tips: 'Baguio gardens love coffee grounds as they add nitrogen and acidity.' },
    { name: 'Peanut Shells (Nilaga)', type: 'Compost', icon: 'fas fa-cookie', instructions: 'Shells are biodegradable. Place in green bin.', tips: 'Crush them to use as mulch for potted plants.' },
    { name: 'Banana Peels', type: 'Compost', icon: 'fas fa-carrot', instructions: 'Compost. Do not throw on the street!', tips: 'Soak in water to make a potassium-rich "tea" for your plants before composting.' },
    { name: 'Eggshells', type: 'Compost', icon: 'fas fa-egg', instructions: 'Crush and compost.', tips: 'Baguio soil needs calcium; crushed shells prevent blossom end rot in tomatoes.' },
    { name: 'Rice Leftovers (Kanin-baboy)', type: 'Compost', icon: 'fas fa-bowl-rice', instructions: 'If not spoiled, feed to animals. If spoiled, bury in compost.', tips: 'Drain liquid first to avoid attracting pests.' },
    { name: 'Fish Guts/Bones', type: 'Compost', icon: 'fas fa-fish', instructions: 'Bury deep in compost to avoid smell, or wait for garbage truck schedule.', tips: 'In Baguio, freeze meat scraps until collection day to prevent flies.' },
    { name: 'Chicken Bones', type: 'Compost', icon: 'fas fa-drumstick-bite', instructions: 'Biodegradable bin.', tips: 'Do not feed cooked bones to dogs; they splinter.' },
    { name: 'Garden Weeds', type: 'Compost', icon: 'fas fa-leaf', instructions: 'Shake off soil and compost.', tips: 'Hot composting kills weed seeds; cold composting might not.' },
    { name: 'Walnut/Pecan Shells', type: 'Compost', icon: 'fas fa-cookie', instructions: 'Very hard to break down. Crush with a hammer before composting.', tips: 'Good for aeration in potting mix.' },

    // --- 2. PASALUBONG & TOURISM PACKAGING ---
    { name: 'Good Shepherd Ube Jar (Glass)', type: 'Recyclable', icon: 'fas fa-wine-bottle', instructions: 'Wash thoroughly. Remove lid. Place in Recyclable bin.', tips: 'These jars are high quality; reuse them for storage or spices.' },
    { name: 'Peanut Brittle Jar (Plastic)', type: 'Recyclable', icon: 'fas fa-jar', instructions: 'Rinse out sugar/crumbs. Check bottom for #1 or #5 symbol.', tips: 'Great for organizing nails, screws, or buttons.' },
    { name: 'Sundot Kulangot Shells', type: 'Landfill', icon: 'fas fa-circle', instructions: 'The shells are bamboo/paper but usually glued/painted. Treat as residual.', tips: 'The tiny red split sticks are residual waste.' },
    { name: 'Woven Basket (Pasalubong Container)', type: 'Special', icon: 'fas fa-shopping-basket', instructions: 'Reuse! If broken, the wood part is compostable, but wire/glue is trash.', tips: 'These make great planters for succulents.' },
    { name: 'Lengua de Gato Container', type: 'Recyclable', icon: 'fas fa-box', instructions: 'Usually hard plastic. Clean and recycle.', tips: 'Reuse as a lunch box or pencil case.' },
    { name: 'Strawberry Taho Cup', type: 'Recyclable', icon: 'fas fa-glass-water', instructions: 'Rinse sticky syrup. Straw is trash (residual). Lid is recyclable.', tips: 'Bring your own tumbler to burnham park to reduce this waste!' },
    { name: 'Pizza Box (Greasy)', type: 'Compost', icon: 'fas fa-pizza-slice', instructions: 'Compost the greasy part. Recycle the clean lid.', tips: 'Do not recycle grease-soaked paper.' },
    { name: 'Styrofoam (Food Packs)', type: 'Landfill', icon: 'fas fa-cube', instructions: 'Baguio strictly limits styro use. If you have it, it goes to Residual.', tips: 'Bring your own "baonan" when buying takeout.' },
    { name: 'Wooden Chopsticks', type: 'Compost', icon: 'fas fa-utensils', instructions: 'Biodegradable wood. Break them to save space.', tips: 'Used chopsticks can be plant markers.' },
    { name: 'Plastic Spoon/Fork', type: 'Recyclable', icon: 'fas fa-utensils', instructions: 'Wash off food oils. Recycle if clean, otherwise Residual.', tips: 'Carry a metal utensil set in your bag.' },

    // --- 3. HOUSEHOLD & UKAY-UKAY (TEXTILES/PLASTICS) ---
    { name: 'Ukay-Ukay Clothes (Unusable)', type: 'Special', icon: 'fas fa-tshirt', instructions: 'Textile recycling if available. Otherwise, cut into rags (basahan).', tips: 'Do not throw whole clothes in landfill; synthetic fibers take forever to rot.' },
    { name: 'Worn-out Slippers/Shoes', type: 'Landfill', icon: 'fas fa-shoe-prints', instructions: 'Rubber/mixed materials are usually Residual.', tips: 'Clean old shoes and donate if they are still wearable.' },
    { name: 'Walis Tambo (Broken)', type: 'Compost', icon: 'fas fa-broom', instructions: 'The grass part is compostable. The plastic handle/wire is Residual/Recyclable.', tips: 'Separate the materials before disposal.' },
    { name: 'Walis Tingting', type: 'Compost', icon: 'fas fa-broom', instructions: 'Wood/stick parts are biodegradable.', tips: 'Chop up for faster composting.' },
    { name: 'Broken Umbrella', type: 'Special', icon: 'fas fa-umbrella', instructions: 'Metal ribs are scrap metal (sellable). Fabric is residual.', tips: 'Baguio winds break many umbrellas; invest in a sturdy one.' },
    { name: 'Shampoo Sachets', type: 'Special', icon: 'fas fa-soap', instructions: 'Ecobricks or Residual. Rinse and dry.', tips: 'Cut them open to clean properly. Stuff into a PET bottle to make an Ecobrick.' },
    { name: 'Coffee Sachets (3-in-1)', type: 'Special', icon: 'fas fa-mug-hot', instructions: 'Ecobricks or Residual. Foil-lined plastic is hard to recycle.', tips: 'Ecobricking is popular in Cordillera schools.' },
    { name: 'Laundry Powder Packs', type: 'Special', icon: 'fas fa-soap', instructions: 'Ecobricks or Residual.', tips: 'Buy bulk sizes to reduce small plastic waste.' },
    { name: 'Toothpaste Tubes', type: 'Landfill', icon: 'fas fa-tooth', instructions: 'Mixed plastic/aluminum. Generally residual.', tips: 'Cut open to get the last bit of paste.' },
    { name: 'Old Sponge', type: 'Landfill', icon: 'fas fa-soap', instructions: 'Synthetic sponges are plastic. Trash.', tips: 'Switch to natural luffa (patola) which is compostable.' },

    // --- 4. PACKAGING & RECYCLABLES (NARERECYCLE) ---
    { name: 'Plastic Water Bottle (PET)', type: 'Recyclable', icon: 'fas fa-bottle-water', instructions: 'Empty and crush. Sell to junk shop or place in recyclable bin.', tips: 'Keep caps on.' },
    { name: 'Cardboard Box (Balikbayan Box)', type: 'Recyclable', icon: 'fas fa-box-open', instructions: 'Flatten. Keep dry (wet cardboard cannot be recycled).', tips: 'Remove tape.' },
    { name: 'Newspaper', type: 'Recyclable', icon: 'fas fa-newspaper', instructions: 'Stack neatly. Keep dry.', tips: 'Can be used for wrapping ripening fruits or cleaning windows.' },
    { name: 'White Paper (Bond Paper)', type: 'Recyclable', icon: 'fas fa-file-alt', instructions: 'Clean paper only. No food stains.', tips: 'Shredded paper can go to compost (browns).' },
    { name: 'Tin Cans (Sardines/Corned Beef)', type: 'Recyclable', icon: 'fas fa-can-food', instructions: 'Rinse thoroughly. Place lid inside can and pinch shut.', tips: 'Sellable at junk shops.' },
    { name: 'Aluminum Cans (Softdrinks/Beer)', type: 'Recyclable', icon: 'fas fa-beer', instructions: 'Crush to save space. High value recyclable.', tips: 'Donate to collectors.' },
    { name: 'Glass Bottles (Gin/Beer)', type: 'Recyclable', icon: 'fas fa-wine-bottle', instructions: 'Rinse. Sort by color if required.', tips: 'Intact bottles often have a deposit value at stores.' },
    { name: 'Vegetable Sacks (Plastic Mesh)', type: 'Recyclable', icon: 'fas fa-sack-dollar', instructions: 'Reuse for storage or give back to vendors.', tips: 'If torn, put in residual/ecobrick.' },
    { name: 'Plastic Twine (Straw)', type: 'Landfill', icon: 'fas fa-grip-lines', instructions: 'Residual. Dangerous to wildlife if loose.', tips: 'Reuse for tying garden plants.' },
    { name: 'Bubble Wrap', type: 'Special', icon: 'fas fa-box', instructions: 'Reuse or drop off at courier stations.', tips: 'Do not put in standard recycling bin.' },

    // --- 5. HAZARDOUS & SPECIAL (DELIKADO) ---
    { name: 'Batteries', type: 'Hazardous', icon: 'fas fa-battery-full', instructions: 'Never trash. Seal ends with tape. Keep in a jar and wait for e-waste collection.', tips: 'Leaking batteries poison the soil.' },
    { name: 'Light Bulbs (CFL/Fluorescent)', type: 'Hazardous', icon: 'far fa-lightbulb', instructions: 'Contains mercury. Wrap in paper/box to prevent breaking. Label "Hazardous".', tips: 'Do not vacuum if broken.' },
    { name: 'Spray Paint Cans', type: 'Hazardous', icon: 'fas fa-spray-can', instructions: 'Must be empty. Do not puncture.', tips: 'Contains pressurized gas.' },
    { name: 'Used Motor Oil', type: 'Hazardous', icon: 'fas fa-oil-can', instructions: 'Take to auto shop or hazardous waste center.', tips: 'Never pour down Baguio drains; it flows to rivers.' },
    { name: 'Broken Glass', type: 'Special', icon: 'fas fa-heart-broken', instructions: 'Wrap heavily in newspaper/box. Label "BROKEN GLASS" for collector safety.', tips: 'Do not mix with regular recyclables.' },
    { name: 'Medical Masks', type: 'Landfill', icon: 'fas fa-head-side-mask', instructions: 'Cut straps. Put in yellow bin or separate bag labeled "Medical Waste".', tips: 'Do not recycle.' },
    { name: 'Diapers/Napkins', type: 'Landfill', icon: 'fas fa-baby', instructions: 'Wrap tight. Residual waste.', tips: 'Highly contaminating.' },
    { name: 'Cat Litter/Dog Poop', type: 'Landfill', icon: 'fas fa-poop', instructions: 'Wrap in plastic. Do not compost (pathogens).', tips: 'Burying in non-food garden spots is an alternative.' },
    { name: 'Empty Paint Cans (Metal)', type: 'Recyclable', icon: 'fas fa-fill-drip', instructions: 'If dry/empty, recycle metal. If wet, hazardous.', tips: 'Dry out latex paint with sand/kitty litter.' },
    { name: 'Electronics (Old Phones/Chargers)', type: 'Electronic', icon: 'fas fa-plug', instructions: 'E-waste. Donate or wait for e-waste drive.', tips: 'Contains gold/copper but also lead.' },

    // --- 6. BAGUIO SPECIFIC LIFESTYLE ---
    { name: 'Charcoal Ash (Uling)', type: 'Compost', icon: 'fas fa-fire', instructions: 'Cool completely. Add to compost or soil.', tips: 'Good for neutralizing acidic soil.' },
    { name: 'Candle Wax (Votive)', type: 'Landfill', icon: 'fas fa-fire', instructions: 'Residual.', tips: 'Melt down old wax to make new candles.' },
    { name: 'Cigarette Butts', type: 'Landfill', icon: 'fas fa-smoking', instructions: 'Residual. Toxic to plants.', tips: 'Currently the #1 ocean pollutant. Bin it properly.' },
    { name: 'Tetra Pak (Juice/Milk)', type: 'Recyclable', icon: 'fas fa-box', instructions: 'Rinse, flatten. Some junk shops buy these.', tips: 'Composite material (paper+plastic+foil).' },
    { name: 'Plastic Cups (Milk Tea)', type: 'Recyclable', icon: 'fas fa-glass-water', instructions: 'Rinse. #1 PET or #5 PP usually.', tips: 'Film seal is residual.' },
    { name: 'Receipts (Thermal)', type: 'Landfill', icon: 'fas fa-receipt', instructions: 'Contains BPA. Do not recycle.', tips: '' },
    { name: 'Rubber Bands', type: 'Landfill', icon: 'fas fa-ring', instructions: 'Reuse or trash. Taking years to decompose.', tips: '' },
    { name: 'Chip Bags (Foil Lined)', type: 'Landfill', icon: 'fas fa-cookie-bite', instructions: 'Ecobrick or Residual.', tips: '' },
    { name: 'Ceramics (Broken Mugs)', type: 'Landfill', icon: 'fas fa-coffee', instructions: 'Not recyclable glass. Wrap and trash.', tips: 'Use pieces for drainage in plant pots.' },
    { name: 'Wire Hangers', type: 'Recyclable', icon: 'fas fa-shirt', instructions: 'Metal scrap.', tips: 'Return to dry cleaners if possible.' }
];

@Component({
  selector: 'app-waste-guide',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="max-w-6xl mx-auto">
      
      <div class="mb-8">
        <h2 class="text-3xl font-bold text-gray-800 flex items-center gap-2">
          <i class="fas fa-search text-emerald-500"></i> Waste Sorting Guide
        </h2>
        <p class="text-gray-500 mt-1">Search our database for proper disposal instructions.</p>
      </div>

      <div class="bg-white p-2 rounded-xl shadow-sm border border-gray-200 mb-6 flex items-center">
        <i class="fas fa-search text-gray-400 ml-4"></i>
        <input 
          type="text" 
          [ngModel]="searchQuery()"
          (ngModelChange)="onSearchChange($event)"
          placeholder="Search for items (e.g., plastic, battery, pizza...)" 
          class="w-full p-3 outline-none text-gray-700 placeholder-gray-400"
        >
      </div>

      <div class="flex flex-wrap gap-3 mb-8">
        <button 
          *ngFor="let filter of filters"
          (click)="setFilter(filter)"
          [class.bg-gray-800]="activeFilter() === filter"
          [class.text-white]="activeFilter() === filter"
          [class.bg-white]="activeFilter() !== filter"
          [class.text-gray-600]="activeFilter() !== filter"
          class="px-4 py-2 rounded-full text-sm font-medium shadow-sm border border-gray-200 transition hover:bg-gray-50">
          {{ filter }}
        </button>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        
        <div *ngFor="let item of items()" class="bg-white rounded-xl shadow-sm p-6 border border-gray-100 hover:shadow-md transition">
          
          <div class="flex justify-between items-start mb-4">
            <div>
              <h3 class="text-lg font-bold text-gray-800">{{ item.name }}</h3>
              <span [ngClass]="getBadgeClass(item.type)" class="inline-block px-2 py-1 rounded text-[10px] font-bold mt-1 uppercase tracking-wide">
                {{ item.type }}
              </span>
            </div>
            <div class="w-10 h-10 bg-gray-50 rounded-lg flex items-center justify-center text-gray-500">
               <i [class]="item.icon" class="text-xl"></i>
            </div>
          </div>

          <div class="mb-4">
            <h4 class="text-xs font-bold text-gray-400 uppercase mb-1">Instructions</h4>
            <p class="text-sm text-gray-600 leading-relaxed">{{ item.instructions }}</p>
          </div>

          <div class="pt-4 border-t border-gray-50">
            <h4 class="text-xs font-bold text-yellow-600 mb-1 flex items-center gap-1">
              <i class="fas fa-lightbulb"></i> Tip:
            </h4>
            <p class="text-xs text-gray-500">{{ item.tips }}</p>
          </div>

        </div>
      </div>

      <div *ngIf="items().length === 0" class="text-center py-20 bg-white rounded-xl border border-dashed border-gray-200">
        <div class="text-gray-300 text-5xl mb-4"><i class="fas fa-search"></i></div>
        <p class="text-gray-500">No matching items found.</p>
      </div>

    </div>
  `
})
export class WasteGuide implements OnInit {
  // Removed HttpClient injection

  items = signal<WasteItem[]>([]);
  searchQuery = signal('');
  activeFilter = signal('All');
  
  filters = ['All', 'Recyclable', 'Compost', 'Hazardous', 'Electronic', 'Landfill', 'Special'];
  
  private searchSubject = new Subject<string>();

  ngOnInit() {
    this.fetchItems(); 

    this.searchSubject.pipe(
      debounceTime(300),
      distinctUntilChanged()
    ).subscribe(value => {
      this.searchQuery.set(value);
      this.fetchItems();
    });
  }

  onSearchChange(value: string) {
    this.searchSubject.next(value);
  }

  setFilter(filter: string) {
    this.activeFilter.set(filter);
    this.fetchItems();
  }

  fetchItems() {
    const query = this.searchQuery().toLowerCase();
    const type = this.activeFilter();

    // Local Filtering Logic (Replaces API call)
    let results = WASTE_DATA;

    // 1. Filter by Type
    if (type && type !== 'All') {
      results = results.filter(item => item.type === type);
    }

    // 2. Filter by Search Query
    if (query) {
      results = results.filter(item => 
        item.name.toLowerCase().includes(query) || 
        item.instructions.toLowerCase().includes(query)
      );
    }

    this.items.set(results);
  }

  getBadgeClass(type: string) {
    switch(type) {
      case 'Recyclable': return 'bg-green-100 text-green-800';
      case 'Compost': return 'bg-yellow-100 text-yellow-800';
      case 'Hazardous': return 'bg-red-100 text-red-800';
      case 'Electronic': return 'bg-blue-100 text-blue-800';
      case 'Special': return 'bg-purple-100 text-purple-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  }
}