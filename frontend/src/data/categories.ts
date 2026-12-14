import type { Category } from '../types'

const s = (name: string) => ({ name, slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') })

export const categories: Category[] = [
  {
    slug: 'microcontrollers',
    name: 'Microcontrollers',
    description: 'ESP32, Arduino, STM32, RP2040 & Raspberry Pi',
    image: '/images/products/uno.jpg',
    subcategories: ['ESP32', 'ESP32-S3', 'ESP8266', 'Arduino UNO', 'Arduino Nano', 'Arduino Mega', 'Raspberry Pi', 'STM32', 'RP2040'].map(s),
  },
  {
    slug: 'sensors',
    name: 'Sensors',
    description: 'Temperature, ultrasonic, PIR, gas, current & more',
    image: '/images/products/ultrasonic.jpg',
    subcategories: ['Temperature Sensors', 'Humidity Sensors', 'Ultrasonic Sensors', 'IR Sensors', 'PIR Sensors', 'Gas Sensors', 'Pressure Sensors', 'Vibration Sensors', 'Soil Moisture Sensors', 'Current Sensors', 'Voltage Sensors', 'Water Level Sensors'].map(s),
  },
  {
    slug: 'electronic-modules',
    name: 'Electronic Modules',
    description: 'RFID, Wi-Fi, GSM, GPS, LoRa, relay & displays',
    image: '/images/products/rfid.jpg',
    subcategories: ['RFID Modules', 'Wi-Fi Modules', 'Bluetooth Modules', 'GSM Modules', 'GPS Modules', 'LoRa Modules', 'Relay Modules', 'Display Modules', 'Motor Driver Modules'].map(s),
  },
  {
    slug: 'electronic-components',
    name: 'Electronic Components',
    description: 'Resistors, capacitors, MOSFETs, ICs & LEDs',
    image: '/images/products/components.jpg',
    subcategories: ['Resistors', 'Capacitors', 'Diodes', 'Transistors', 'MOSFETs', 'ICs', 'LEDs', 'Crystals', 'Connectors'].map(s),
  },
  {
    slug: 'wires-connectors',
    name: 'Wires & Connectors',
    description: 'Jumpers, breadboards, headers & JST',
    image: '/images/products/jumper.jpg',
    subcategories: ['Jumper Wires', 'Breadboards', 'Dupont Wires', 'USB Cables', 'Type-C Cables', 'Pin Headers', 'Terminal Blocks', 'JST Connectors', 'PCB Connectors'].map(s),
  },
  {
    slug: 'power-supply',
    name: 'Power Supply',
    description: 'Buck/boost, TP4056, regulators & batteries',
    image: '/images/products/buck.jpg',
    subcategories: ['Buck Converters', 'Boost Converters', 'DC-DC Modules', 'Battery Modules', 'TP4056 Chargers', 'Voltage Regulators', 'Power Adapters', 'Lithium Batteries'].map(s),
  },
  {
    slug: 'development-boards',
    name: 'Development Boards',
    description: 'ESP32, Arduino, Pi & STM32 dev boards',
    image: '/images/products/esp32-devkit.jpg',
    subcategories: ['ESP32 Development Boards', 'Arduino Development Boards', 'Raspberry Pi Boards', 'STM32 Development Boards'].map(s),
  },
  {
    slug: 'robotics-automation',
    name: 'Robotics & Automation',
    description: 'Servo, DC & stepper motors, drivers, wheels',
    image: '/images/products/servo.jpg',
    subcategories: ['Servo Motors', 'DC Motors', 'Stepper Motors', 'Motor Drivers', 'Robotic Wheels', 'Robotics Kits'].map(s),
  },
  {
    slug: 'diy-kits',
    name: 'DIY Electronics Kits',
    description: 'Arduino, ESP32, IoT & robotics starter kits',
    image: '/images/products/kit.jpg',
    subcategories: ['Arduino Starter Kits', 'ESP32 Starter Kits', 'IoT Starter Kits', 'Robotics Kits', 'Sensor Kits', 'Educational Kits'].map(s),
  },
  {
    slug: 'tools-accessories',
    name: 'Tools & Accessories',
    description: 'Soldering, multimeters, PCBs & tool kits',
    image: '/images/products/multimeter.jpg',
    subcategories: ['Soldering Irons', 'Multimeters', 'PCB Boards', 'Perfboards', 'Screwdrivers', 'Wire Strippers', 'Electronic Tool Kits'].map(s),
  },
]

export const getCategory = (slug: string) => categories.find((c) => c.slug === slug)
