'use client';

import React, { useState } from 'react';
import { useAuth } from '../../../core/auth/AuthContext';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import { UserCheck, CreditCard, TrendingUp, Navigation, Mail, ArrowUpRight } from 'lucide-react';
import { formatCurrency, formatPercent } from '../../../lib/utils';

export default function GuardianWorkspacePage() {
  const { user } = useAuth();
  const [selectedWard, setSelectedWard] = useState('ward-1');

  const wards = [
    { id: 'ward-1', name: 'Aarav Sharma', class: 'Class 10-A', roll: '#1024', attendance: 94.2, feeDue: 0 },
    { id: 'ward-2', name: 'Diya Sharma', class: 'Class 6-B', roll: '#0618', attendance: 98.0, feeDue: 4500 },
  ];

  const currentWard = wards.find(w => w.id === selectedWard) || wards[0];

  return (
    <div className="space-y-8">
      {/* Ward Selector Bar */}
      <div className="bg-surface-white p-5 rounded-2xl border border-sandstone shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-walnut">Parent & Guardian Workspace</span>
            <Badge variant="walnut" size="sm">2 Wards Enrolled</Badge>
          </div>
          <h1 className="text-xl font-semibold text-espresso">
            Family Command Center • {user?.first_name || user?.username || 'Parent'}
          </h1>
        </div>

        {/* Multi-Child Selector */}
        <div className="flex items-center gap-2 bg-sandstoneLight/30 p-1 rounded-xl border border-hairline">
          {wards.map(w => (
            <button
              key={w.id}
              onClick={() => setSelectedWard(w.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                selectedWard === w.id
                  ? 'bg-surface-white text-espresso shadow-subtle font-semibold'
                  : 'text-taupe hover:text-espresso'
              }`}
            >
              {w.name} ({w.class})
            </button>
          ))}
        </div>
      </div>

      {/* Ward Snapshot Tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-taupeMuted">Ward Attendance</span>
              <UserCheck className="w-4 h-4 text-walnut" />
            </div>
            <div className="mt-3 text-2xl font-bold text-espresso tabular-nums">
              {formatPercent(currentWard.attendance)}
            </div>
            <div className="mt-1 text-xs text-[#225939] font-medium">Present today (Checked-in 08:15 AM)</div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-taupeMuted">Outstanding School Fees</span>
              <CreditCard className="w-4 h-4 text-walnut" />
            </div>
            <div className="mt-3 text-2xl font-bold text-espresso tabular-nums">
              {formatCurrency(currentWard.feeDue)}
            </div>
            <div className="mt-1 text-xs text-taupe">
              {currentWard.feeDue > 0 ? (
                <span className="text-[#7A4D12] font-medium">Term 2 Tuition Due on 15 Nov</span>
              ) : (
                <span className="text-[#225939] font-medium">Account up-to-date</span>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-taupeMuted">Transit Status</span>
              <Navigation className="w-4 h-4 text-walnut" />
            </div>
            <div className="mt-3 text-2xl font-bold text-espresso">Route #4</div>
            <div className="mt-1 text-xs text-taupe">Bus arriving school gate at 03:45 PM</div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Card hoverable>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-espresso">Pay Outstanding Fees Online</h3>
              <p className="text-xs text-taupe mt-0.5">Instant settlement with digital receipt download</p>
            </div>
            <Button variant="primary" size="sm" rightIcon={<ArrowUpRight className="w-3.5 h-3.5" />}>
              Pay Now
            </Button>
          </CardContent>
        </Card>

        <Card hoverable>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-espresso">Message Class Teacher</h3>
              <p className="text-xs text-taupe mt-0.5">Direct institutional communication with faculty</p>
            </div>
            <Button variant="outline" size="sm" leftIcon={<Mail className="w-3.5 h-3.5" />}>
              Send Note
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

