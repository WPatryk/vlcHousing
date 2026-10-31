"use client";

import React from "react";
import { CargoBox } from "@/db/schema";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { formatKg } from "@/lib/i18n/trip_format";
import { CargoBoxCard } from "./CargoBoxCard";
import { CargoCardActionHandlers } from "./types";
import { Car, Truck, Tag, ShoppingCart } from "lucide-react";

export interface CargoChannelTabsProps extends CargoCardActionHandlers {
  channels: {
    carTrunk: { totalWeightKg: number };
    courierFreight: { totalWeightKg: number };
    sellWaw: { totalWeightKg: number };
    buyVlc: { totalWeightKg: number };
  };
  trunkBoxes: CargoBox[];
  freightBoxes: CargoBox[];
  sellBoxes: CargoBox[];
  buyBoxes: CargoBox[];
}

export function CargoChannelTabs({
  channels,
  trunkBoxes,
  freightBoxes,
  sellBoxes,
  buyBoxes,
  onStatusChange,
  onInspect,
  onEdit,
  onDelete,
  isPending = false,
}: CargoChannelTabsProps) {
  const { t, language } = useLanguage();

  const renderCardList = (boxes: CargoBox[]) => {
    if (boxes.length === 0) {
      return (
        <p className="text-xs text-stone-400 text-center py-6">{t.cargo.emptyCargo}</p>
      );
    }
    return boxes.map((box) => (
      <CargoBoxCard
        key={box.id}
        box={box}
        onStatusChange={onStatusChange}
        onInspect={onInspect}
        onEdit={onEdit}
        onDelete={onDelete}
        isPending={isPending}
      />
    ));
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Column 1: Car Trunk */}
      <div className="bg-white border border-stone-200/90 rounded-3xl p-5 space-y-3.5 shadow-sm">
        <div className="flex items-center justify-between border-b border-stone-200 pb-3">
          <div className="flex items-center gap-1.5 text-xs font-serif font-bold text-stone-900">
            <Car className="w-4 h-4 text-sage-600" /> {t.cargo.channelTrunk} ({formatKg(channels.carTrunk.totalWeightKg, language)})
          </div>
          <span className="text-[11px] font-bold bg-sage-100 text-sage-800 border border-sage-200 px-2.5 py-0.5 rounded-full font-mono">
            {trunkBoxes.length}
          </span>
        </div>
        <div className="space-y-3">{renderCardList(trunkBoxes)}</div>
      </div>

      {/* Column 2: Courier Freight */}
      <div className="bg-white border border-stone-200/90 rounded-3xl p-5 space-y-3.5 shadow-sm">
        <div className="flex items-center justify-between border-b border-stone-200 pb-3">
          <div className="flex items-center gap-1.5 text-xs font-serif font-bold text-stone-900">
            <Truck className="w-4 h-4 text-sky-600" /> {t.cargo.channelCourier} ({formatKg(channels.courierFreight.totalWeightKg, language)})
          </div>
          <span className="text-[11px] font-bold bg-sky-100 text-sky-800 border border-sky-200 px-2.5 py-0.5 rounded-full font-mono">
            {freightBoxes.length}
          </span>
        </div>
        <div className="space-y-3">{renderCardList(freightBoxes)}</div>
      </div>

      {/* Column 3: Sell / Donate in WAW */}
      <div className="bg-white border border-stone-200/90 rounded-3xl p-5 space-y-3.5 shadow-sm">
        <div className="flex items-center justify-between border-b border-stone-200 pb-3">
          <div className="flex items-center gap-1.5 text-xs font-serif font-bold text-stone-900">
            <Tag className="w-4 h-4 text-amber-600" /> {t.cargo.channelSell} ({formatKg(channels.sellWaw.totalWeightKg, language)})
          </div>
          <span className="text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-200 px-2.5 py-0.5 rounded-full font-mono">
            {sellBoxes.length}
          </span>
        </div>
        <div className="space-y-3">{renderCardList(sellBoxes)}</div>
      </div>

      {/* Column 4: Buy in Valencia */}
      <div className="bg-white border border-stone-200/90 rounded-3xl p-5 space-y-3.5 shadow-sm">
        <div className="flex items-center justify-between border-b border-stone-200 pb-3">
          <div className="flex items-center gap-1.5 text-xs font-serif font-bold text-stone-900">
            <ShoppingCart className="w-4 h-4 text-terracotta-600" /> {t.cargo.channelBuy} ({formatKg(channels.buyVlc.totalWeightKg, language)})
          </div>
          <span className="text-[11px] font-bold bg-amber-100 text-amber-900 border border-amber-200 px-2.5 py-0.5 rounded-full font-mono">
            {buyBoxes.length}
          </span>
        </div>
        <div className="space-y-3">{renderCardList(buyBoxes)}</div>
      </div>
    </div>
  );
}
