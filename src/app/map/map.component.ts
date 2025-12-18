import { Component, OnInit, OnDestroy, AfterViewInit, inject } from '@angular/core';
import * as L from 'leaflet';
import { MatDialog } from '@angular/material/dialog';
import { SupabaseService, Appostamento } from '../services/supabase.service';
import { ControlliDialog } from '../controlli-dialog/controlli-dialog';

@Component({
  selector: 'app-map',
  imports: [],
  templateUrl: './map.component.html',
  styleUrl: './map.component.css'
})
export class MapComponent implements OnInit, AfterViewInit, OnDestroy {
  private supabaseService = inject(SupabaseService);
  private dialog = inject(MatDialog);
  private map?: L.Map;
  private userMarker?: L.Marker;
  private markersLayer?: L.LayerGroup;
  private moveEndTimeout?: number;
  private colombacciIcon?: L.DivIcon;
  private minutaSelvaggina?: L.DivIcon;
  private acquaticiIcon?: L.DivIcon;
  private isLoading = false;

  ngOnInit(): void {
    // Fix for default marker icon issue with Webpack
    const iconRetinaUrl = 'assets/marker-icon-2x.png';
    const iconUrl = 'assets/marker-icon.png';
    const shadowUrl = 'assets/marker-shadow.png';
    const iconDefault = L.icon({
      iconRetinaUrl,
      iconUrl,
      shadowUrl,
      iconSize: [25, 41],
      iconAnchor: [12, 41],
      popupAnchor: [1, -34],
      tooltipAnchor: [16, -28],
      shadowSize: [41, 41]
    });
    L.Marker.prototype.options.icon = iconDefault;

    // Create custom icons for different tipologie
    // Colombacci - Blue circle
    this.colombacciIcon = L.divIcon({
      className: 'custom-marker',
      html: '<div style="background-color: #2196F3; width: 12px; height: 12px; border-radius: 50%; border: 2px solid white; box-shadow: 0 0 4px rgba(0,0,0,0.5);"></div>',
      iconSize: [12, 12],
      iconAnchor: [6, 6],
      popupAnchor: [0, -6]
    });

    // Minuta selvaggina - Red square
    this.minutaSelvaggina = L.divIcon({
      className: 'custom-marker',
      html: '<div style="background-color: #F44336; width: 12px; height: 12px; border: 2px solid white; box-shadow: 0 0 4px rgba(0,0,0,0.5);"></div>',
      iconSize: [12, 12],
      iconAnchor: [6, 6],
      popupAnchor: [0, -6]
    });

    // Acquatici - Green triangle
    this.acquaticiIcon = L.divIcon({
      className: 'custom-marker',
      html: '<div style="width: 0; height: 0; border-left: 8px solid transparent; border-right: 8px solid transparent; border-bottom: 14px solid #4CAF50; filter: drop-shadow(0 0 2px rgba(0,0,0,0.5));"></div>',
      iconSize: [16, 14],
      iconAnchor: [8, 14],
      popupAnchor: [0, -14]
    });
  }

  ngAfterViewInit(): void {
    this.initMap();
  }

  ngOnDestroy(): void {
    if (this.moveEndTimeout) {
      clearTimeout(this.moveEndTimeout);
    }
    if (this.map) {
      this.map.remove();
    }
  }

  private initMap(): void {
    // Initialize map centered on Italy (default fallback)
    this.map = L.map('map', {
      center: [42.5, 12.5], // Coordinates for center of Italy
      zoom: 6,
      preferCanvas: false
    });

    // Add OpenStreetMap tile layer
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      minZoom: 3,
      attribution: '© OpenStreetMap contributors'
    }).addTo(this.map);

    // Fix for tile rendering issues
    setTimeout(() => {
      if (this.map) {
        this.map.invalidateSize();
      }
    }, 100);

    // Add scale control (km)
    L.control.scale({
      position: 'bottomleft',
      metric: true,
      imperial: false
    }).addTo(this.map);

    // Add custom locate button
    this.addLocateControl();

    // Try to get user's location
    this.getUserLocation();

    // Initialize markers layer
    this.markersLayer = L.layerGroup().addTo(this.map);

    // Load and display markers from CSV (viewport-based)
    this.loadVisibleAppostamenti();

    // Add listener for map movement with debouncing
    this.map.on('moveend', () => {
      if (this.moveEndTimeout) {
        clearTimeout(this.moveEndTimeout);
      }
      this.moveEndTimeout = window.setTimeout(() => {
        this.loadVisibleAppostamenti();
      }, 300); // 300ms debounce delay
    });
  }

  private async loadVisibleAppostamenti(): Promise<void> {
    if (!this.map || !this.markersLayer || this.isLoading) return;

    // Clear existing markers
    this.markersLayer.clearLayers();

    // Get current zoom level
    const zoom = this.map.getZoom();

    // Only show markers if zoomed in enough (roughly 2km scale or less)
    // This corresponds to zoom level 13 or higher
    if (zoom < 13) {
      console.log(`Zoom level ${zoom} too low - markers hidden (zoom to 13+ to see markers)`);
      return;
    }

    // Get current map bounds
    const mapBounds = this.map.getBounds();
    const bounds = {
      north: mapBounds.getNorth(),
      south: mapBounds.getSouth(),
      east: mapBounds.getEast(),
      west: mapBounds.getWest()
    };

    try {
      this.isLoading = true;

      // Fetch appostamenti from Supabase within the visible bounds
      const visibleMarkers = await this.supabaseService.getAppostamentiInBounds(bounds);

      // Add only visible markers to the map
      visibleMarkers.forEach((marker: Appostamento) => {
        // Select icon based on tipologia
        let icon: L.DivIcon | undefined;
        if (marker.tipologia === 'colombacci') {
          icon = this.colombacciIcon;
        } else if (marker.tipologia === 'minuta selvaggina') {
          icon = this.minutaSelvaggina;
        } else if (marker.tipologia === 'acquatici') {
          icon = this.acquaticiIcon;
        }

        const leafletMarker = L.marker([marker.lat, marker.lon], { icon });
        leafletMarker.addTo(this.markersLayer!);

        // Create popup content with button
        const popupContent = `
          <div style="text-align: center;">
            <strong>${marker.tabella_rt}</strong><br>
            <small>${marker.tipologia}</small><br>
            <button
              id="controlli-btn-${marker.id}"
              style="margin-top: 8px; padding: 6px 12px; background: #3f51b5; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 12px;">
              Visualizza Controlli
            </button>
          </div>
        `;

        leafletMarker.bindPopup(popupContent);

        // Add click event to button after popup opens
        leafletMarker.on('popupopen', () => {
          const btn = document.getElementById(`controlli-btn-${marker.id}`);
          if (btn) {
            btn.onclick = (e) => {
              e.stopPropagation();
              this.openControlliDialog(marker);
            };
          }
        });
      });

      console.log(`Loaded ${visibleMarkers.length} appostamenti from Supabase (visible in viewport, zoom: ${zoom})`);
    } catch (error) {
      console.error('Error loading appostamenti:', error);
    } finally {
      this.isLoading = false;
    }
  }

  private addLocateControl(): void {
    if (!this.map) return;

    const LocateControl = L.Control.extend({
      options: {
        position: 'topleft'
      },

      onAdd: () => {
        const container = L.DomUtil.create('div', 'leaflet-bar leaflet-control leaflet-control-custom');

        container.innerHTML = `
          <a href="#" title="Mostra la tua posizione" role="button" aria-label="Mostra la tua posizione">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="10"></circle>
              <circle cx="12" cy="12" r="3"></circle>
            </svg>
          </a>
        `;

        container.style.backgroundColor = 'white';
        container.style.width = '30px';
        container.style.height = '30px';
        container.style.cursor = 'pointer';
        container.style.display = 'flex';
        container.style.alignItems = 'center';
        container.style.justifyContent = 'center';

        container.onclick = (e) => {
          e.preventDefault();
          this.locateUser();
        };

        return container;
      }
    });

    this.map.addControl(new LocateControl());
  }

  private locateUser(): void {
    this.getUserLocation();
  }

  private getUserLocation(): void {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;

          if (this.map) {
            // Center map on user's location
            this.map.setView([lat, lng], 13);

            // Remove existing marker if present
            if (this.userMarker) {
              this.map.removeLayer(this.userMarker);
            }

            // Add a marker at user's location
            this.userMarker = L.marker([lat, lng])
              .addTo(this.map)
              .bindPopup('La tua posizione')
              .openPopup();
          }
        },
        (error) => {
          console.warn('Geolocation error:', error.message);
          alert('Impossibile ottenere la tua posizione. Assicurati di aver dato i permessi di geolocalizzazione.');
        },
        {
          enableHighAccuracy: true,
          timeout: 5000,
          maximumAge: 0
        }
      );
    } else {
      alert('Il tuo browser non supporta la geolocalizzazione.');
    }
  }

  private openControlliDialog(appostamento: Appostamento): void {
    this.dialog.open(ControlliDialog, {
      width: '600px',
      maxWidth: '90vw',
      data: {
        appostamentoId: appostamento.id,
        appostamentoNome: appostamento.tabella_rt
      }
    });
  }
}
