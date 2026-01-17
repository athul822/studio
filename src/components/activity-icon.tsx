"use client";
import {
    Activity, Apple, Award, Backpack, BedDouble, Bike, Book, 
    BrainCircuit, Briefcase, Brush, Bus, Cake, Calculator, 
    Camera, Car, Cat, CheckCircle, Clapperboard, ClipboardCheck, 
    Clock, Cloud, Code, Coffee, Coins, Compass, Computer, 
    CookingPot, CupSoda, Currency, Dog, Dumbbell, Ear, 
    Feather, Film, Fish, Flag, Flame, Flower, Gamepad2, 
    Gift, Globe, GraduationCap, Hammer, Headphones, Heart, 
    Home, Image, Lamp, Landmark, Languages, Leaf, Lightbulb, 
    Map, Medal, MessageSquare, Mic, Moon, Mountain, MousePointer, 
    Music, Newspaper, Paintbrush, Palette, PenTool, Phone, 
    Piano, PictureInPicture, PiggyBank, Pilcrow, Plane, Puzzle, 
    Pyramid, Recycle, Rocket, Run, Save, Scale, School, 
    Scissors, ScreenShare, Settings, Shield, Ship, ShoppingCart, 
    Smile, Sparkles, Speaker, Star, Store, Sun, Sunrise, 
    Sunset, Swords, Target, Tent, Trophy, Tv, Umbrella, 
    Utensils, Video, Wallet, Watch, Wrench, Zap
} from 'lucide-react';
import type { LucideProps } from 'lucide-react';
import { cn } from "@/lib/utils";

export const iconComponents = {
    Activity, Apple, Award, Backpack, BedDouble, Bike, Book, 
    BrainCircuit, Briefcase, Brush, Bus, Cake, Calculator, 
    Camera, Car, Cat, CheckCircle, Clapperboard, ClipboardCheck, 
    Clock, Cloud, Code, Coffee, Coins, Compass, Computer, 
    CookingPot, CupSoda, Currency, Dog, Dumbbell, Ear, 
    Feather, Film, Fish, Flag, Flame, Flower, Gamepad2, 
    Gift, Globe, GraduationCap, Hammer, Headphones, Heart, 
    Home, Image, Lamp, Landmark, Languages, Leaf, Lightbulb, 
    Map, Medal, MessageSquare, Mic, Moon, Mountain, MousePointer, 
    Music, Newspaper, Paintbrush, Palette, PenTool, Phone, 
    Piano, PictureInPicture, PiggyBank, Pilcrow, Plane, Puzzle, 
    Pyramid, Recycle, Rocket, Run, Save, Scale, School, 
    Scissors, ScreenShare, Settings, Shield, Ship, ShoppingCart, 
    Smile, Sparkles, Speaker, Star, Store, Sun, Sunrise, 
    Sunset, Swords, Target, Tent, Trophy, Tv, Umbrella, 
    Utensils, Video, Wallet, Watch, Wrench, Zap
};

export const iconList = Object.keys(iconComponents) as (keyof typeof iconComponents)[];

export function ActivityIcon({ name, className, ...props }: { name: string } & LucideProps) {
  const Icon = (iconComponents as any)[name] || Activity;
  return <Icon className={cn("h-5 w-5", className)} {...props} />;
}
