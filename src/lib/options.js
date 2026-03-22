import { mvrNowStateRequirements } from "./mvrnow.js";

export const entityTypeOptions = [
  { value: "individual", label: "Individual" },
  { value: "corporation", label: "Corporation" },
  { value: "llc", label: "LLC" },
  { value: "joint_venture", label: "Joint venture" },
  { value: "partnership", label: "Partnership" }
];

export const vehicleClasses = [
  { value: "2a", label: "Class 2a" },
  { value: "2b", label: "Class 2b" },
  { value: "3", label: "Class 3" },
  { value: "4", label: "Class 4" },
  { value: "5", label: "Class 5" },
  { value: "6", label: "Class 6" },
  { value: "7", label: "Class 7" },
  { value: "8", label: "Class 8" }
];

export const vehicleBodyTypes = [
  { value: "pick_up", label: "Pickup" },
  { value: "box_truck", label: "Box Truck" },
  { value: "straight_truck", label: "Straight Truck" },
  { value: "flatbed_truck", label: "Flatbed Truck" },
  { value: "stake_truck", label: "Stake Truck" },
  { value: "tractor", label: "Tractor" },
  { value: "dump_truck", label: "Dump Truck" }
];

export const trailerBodyTypes = [
  { value: "auto_transporter_trailer", label: "Auto Transporter Trailer" },
  { value: "curtain_van_trailer", label: "Curtain Van Trailer" },
  { value: "dry_bulk_trailer", label: "Dry Bulk Trailer" },
  { value: "dry_van_trailer", label: "Dry Van Trailer" },
  { value: "flatbed_trailer", label: "Flatbed Trailer" },
  { value: "gooseneck_trailer", label: "Gooseneck Trailer" },
  { value: "intermodal_container_hauler_trailer", label: "Intermodal Container Hauler Trailer" },
  { value: "low_boy_trailer", label: "Low Boy Trailer" },
  { value: "refrigerated_van_trailer", label: "Refrigerated Van Trailer" },
  { value: "step_deck_trailer", label: "Step Deck Trailer" },
  { value: "tilt_deck_trailer", label: "Tilt Deck Trailer" },
  { value: "utility_trailer", label: "Utility Trailer" },
  { value: "dump_trailer", label: "Dump Trailer" }
];

export const commodityOptions = [
  "agricultural_equipment",
  "agricultural_farm_supplies",
  "alcoholic_beverages",
  "appliances",
  "arms_ammunition_fireworks",
  "asphalt",
  "automobile_parts_and_accessories",
  "automobiles_5_vehicles_or_less",
  "automobiles_6_vehicles_or_more",
  "beer_and_wine",
  "beams",
  "beverages",
  "building_materials",
  "bulk_or_bagged_nuts",
  "cameras_and_film",
  "cannabis_cbd",
  "canned_goods",
  "cement_sand_or_gravel",
  "chemicals_packaged_or_bulk",
  "china_and_ceramics",
  "cigarettes_and_cigars",
  "clothing",
  "coal",
  "computers",
  "contractors_heavy_equipment",
  "cosmetics_and_perfume",
  "cotton",
  "courier_documents",
  "cranes",
  "currency",
  "dairy_products",
  "department_store_goods",
  "documents",
  "drugs",
  "dry_goods",
  "eggs_shell",
  "electrical_supplies_and_fixtures",
  "empty_trailers",
  "farm_products",
  "fertilizer",
  "fine_arts",
  "food_products",
  "fracking",
  "frozen_or_refrigerated",
  "furniture",
  "furs",
  "general_merchandise",
  "glassware",
  "grain_hay_feed",
  "gravel",
  "hanging_meat",
  "hardware_and_paint",
  "hazmat",
  "household_effects",
  "household_goods",
  "intermodal_containers",
  "jewelry",
  "ladies_and_mens_dress_apparel",
  "liquid_haulers",
  "livestock_and_live_poultry",
  "logs",
  "lumber",
  "machinery_light",
  "machinery_and_heavy_equipment",
  "meat",
  "mobile_homes",
  "narcotics",
  "non-ferrous_metal",
  "nursery-plants_trees_flowers",
  "office_equipment",
  "paper_and_paper_products",
  "people",
  "petroleum_products",
  "pipe_cable_and_wire",
  "plumbing_supplies",
  "plastic_and_plastic_products",
  "poultry",
  "power_tools",
  "precious_metals",
  "precious_stones",
  "produce",
  "recreational_vehicles_boats_rvs",
  "refuse_garbage",
  "rugs_and_carpets_oriental",
  "rugs_and_carpets",
  "sand",
  "scrap_metal",
  "seafood",
  "seafood_canned",
  "seafood_fresh",
  "seafood_frozen",
  "seafood_shellfish",
  "shoes",
  "specialized_heavy_haulers",
  "sporting_goods_and_toys",
  "textiles",
  "tires_and_tubes",
  "tobacco",
  "tv_radios_and_stereo_equipment",
  "video_equipment_and_tapes"
];

export const eldVendors = [
  "Not Sure",
  "none",
  "Not On List",
  "ActSoft",
  "Azuga",
  "Cambridge Mobile Telematics",
  "CarrierWeb",
  "Cartasite",
  "eRoad",
  "Fleet Complete",
  "FleetDaddy",
  "Fleetmatics",
  "Fleetsharp (Agilis)",
  "Geotab",
  "GPS Insight",
  "GPS Trackit (3.6)",
  "InTouch GPS (P4)",
  "JJ Keller",
  "KeepTruckin",
  "LinxUp (Agilis)",
  "Motive",
  "Networkfleet",
  "Nextraq",
  "Omnitracs",
  "Orbcomm",
  "PeopleNet",
  "Qv21",
  "Rand McNally",
  "Samsara",
  "Simple Truck ELD",
  "Spireon/FleetLocate",
  "Teletrac Navman Fleet Director",
  "Teletrac Navman Director",
  "Telogis",
  "TeMeDa",
  "TomTom",
  "Transflow",
  "Vehicle Tracking Solutions",
  "Verizon Connect",
  "Workwave",
  "XRS",
  "Zonar Systems",
  "Zubie"
];

export const dataSharingOptions = [
  { value: "eld_only", label: "ELD only" },
  { value: "dash_cam_dual_ai_connected", label: "Dash cam dual AI connected" },
  { value: "None", label: "None" }
];

export const vehicleOwnershipTypes = [
  { value: "Owned", label: "Owned" },
  { value: "Leased", label: "Leased" },
  { value: "Financed", label: "Financed" }
];

export const radiusKeys = [
  { value: "0-50", label: "0-50 miles" },
  { value: "51-200", label: "51-200 miles" },
  { value: "201-500", label: "201-500 miles" },
  { value: "500+", label: "500+ miles" }
];

export const stateOperationOptions = [
  { value: "interstate", label: "Interstate" },
  { value: "intrastate", label: "Intrastate" },
  { value: "all", label: "All" }
];

export const deductibleTypeOptions = [
  { value: "", label: "Not specified" },
  { value: "FollowsPolicy", label: "Follows policy" },
  { value: "Custom", label: "Custom" }
];

export const driverEligibilityOptions = [
  { value: "Covered", label: "Covered" },
  { value: "Excluded", label: "Excluded" }
];

export const driverGenderOptions = [
  { value: "Male", label: "Male" },
  { value: "Female", label: "Female" }
];

export const signFirstOptions = [
  { value: "agent", label: "Agent first" },
  { value: "insured", label: "Insured first" }
];

export const optionsPayload = {
  entityTypeOptions,
  vehicleClasses,
  vehicleBodyTypes,
  trailerBodyTypes,
  commodityOptions,
  eldVendors,
  dataSharingOptions,
  vehicleOwnershipTypes,
  radiusKeys,
  stateOperationOptions,
  deductibleTypeOptions,
  driverEligibilityOptions,
  driverGenderOptions,
  signFirstOptions,
  mvrNowStateRequirements
};
