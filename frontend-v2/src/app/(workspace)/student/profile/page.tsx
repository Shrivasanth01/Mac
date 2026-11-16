'use client';

import React, { useState, useEffect } from 'react';
import { studentApi, StudentFullProfile } from '../../../../lib/api/student.api';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../../../components/ui/Card';
import { Button } from '../../../../components/ui/Button';
import { Badge } from '../../../../components/ui/Badge';
import { User, BookOpen, Phone, MapPin, Shield, RefreshCw, Calendar, Heart } from 'lucide-react';
import { formatDate } from '../../../../lib/utils';

export default function StudentProfilePage() {
  const [profile, setProfile] = useState<StudentFullProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadProfile = async () => {
    setIsLoading(true);
    try {
      const res = await studentApi.getProfile();
      setProfile(res);
    } catch (err) {
      console.error('Failed to load student profile:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-surface-white p-6 rounded-2xl border border-sandstone shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-walnut text-surface-white flex items-center justify-center font-bold text-2xl border border-sandstone shadow-sm">
            {profile?.first_name?.charAt(0) || 'S'}
          </div>
          <div>
            <div className="flex items-center gap-2 mb-0.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-walnut">Authorized Student Record</span>
              <Badge variant="walnut" size="sm" dot>Active Scholar</Badge>
            </div>
            <h1 className="text-2xl font-semibold text-espresso tracking-tight">
              {profile?.full_name || 'Student Profile'}
            </h1>
            <div className="flex items-center gap-3 text-xs text-taupe mt-1 flex-wrap">
              <span>Class: <strong className="text-espresso">{profile?.class_name} — Section {profile?.section_name}</strong></span>
              <span>•</span>
              <span>Admission #: <strong className="text-espresso font-mono">{profile?.admission_number}</strong></span>
              <span>•</span>
              <span>Roll #: <strong className="text-espresso font-mono">#{profile?.roll_number ?? '1'}</strong></span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={loadProfile}
            disabled={isLoading}
            leftIcon={<RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Profile Details Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Personal Details */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Personal Information</CardTitle>
                <CardDescription>Verified demographic data registered with the school</CardDescription>
              </div>
              <User className="w-4 h-4 text-walnut" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="p-3 bg-surface-ground rounded-xl border border-sandstone">
                <span className="text-taupeMuted block text-[10px] uppercase font-semibold">Date of Birth</span>
                <span className="font-semibold text-espresso">
                  {profile?.date_of_birth ? formatDate(profile.date_of_birth) : '—'}
                </span>
              </div>
              <div className="p-3 bg-surface-ground rounded-xl border border-sandstone">
                <span className="text-taupeMuted block text-[10px] uppercase font-semibold">Gender</span>
                <span className="font-semibold text-espresso">{profile?.gender || '—'}</span>
              </div>
              <div className="p-3 bg-surface-ground rounded-xl border border-sandstone">
                <span className="text-taupeMuted block text-[10px] uppercase font-semibold">Blood Group</span>
                <span className="font-semibold text-espresso">{profile?.blood_group || '—'}</span>
              </div>
              <div className="p-3 bg-surface-ground rounded-xl border border-sandstone">
                <span className="text-taupeMuted block text-[10px] uppercase font-semibold">Nationality</span>
                <span className="font-semibold text-espresso">{profile?.nationality || 'Indian'}</span>
              </div>
              <div className="p-3 bg-surface-ground rounded-xl border border-sandstone">
                <span className="text-taupeMuted block text-[10px] uppercase font-semibold">Primary Phone</span>
                <span className="font-mono text-espresso">{profile?.primary_phone || '—'}</span>
              </div>
              <div className="p-3 bg-surface-ground rounded-xl border border-sandstone">
                <span className="text-taupeMuted block text-[10px] uppercase font-semibold">Emergency Contact</span>
                <span className="font-mono text-espresso">{profile?.emergency_contact || '—'}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Academic Details */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Academic Enrollment</CardTitle>
                <CardDescription>Current curriculum cohort and matriculation details</CardDescription>
              </div>
              <BookOpen className="w-4 h-4 text-walnut" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="p-3 bg-surface-ground rounded-xl border border-sandstone">
                <span className="text-taupeMuted block text-[10px] uppercase font-semibold">Academic Standard</span>
                <span className="font-bold text-walnut text-sm">{profile?.class_name}</span>
              </div>
              <div className="p-3 bg-surface-ground rounded-xl border border-sandstone">
                <span className="text-taupeMuted block text-[10px] uppercase font-semibold">Section & Roll</span>
                <span className="font-semibold text-espresso">
                  Section {profile?.section_name} • #{profile?.roll_number ?? '1'}
                </span>
              </div>
              <div className="p-3 bg-surface-ground rounded-xl border border-sandstone">
                <span className="text-taupeMuted block text-[10px] uppercase font-semibold">Admission Date</span>
                <span className="font-mono text-espresso">
                  {profile?.admission_date ? formatDate(profile.admission_date) : 'Registered'}
                </span>
              </div>
              <div className="p-3 bg-surface-ground rounded-xl border border-sandstone">
                <span className="text-taupeMuted block text-[10px] uppercase font-semibold">Academic Year</span>
                <span className="font-semibold text-espresso">{profile?.academic_year || '2026–2027'}</span>
              </div>
              <div className="col-span-2 p-3 bg-surface-ground rounded-xl border border-sandstone">
                <span className="text-taupeMuted block text-[10px] uppercase font-semibold">Residential Address</span>
                <span className="text-espresso">
                  {profile?.address ? `${profile.address}, ${profile.city || ''} ${profile.state || ''} ${profile.postal_code || ''}` : 'On file with school registry'}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Guardian & Family Contacts */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Authorized Guardians & Contacts</CardTitle>
              <CardDescription>Primary guardians authorized for school communications</CardDescription>
            </div>
            <Shield className="w-4 h-4 text-walnut" />
          </div>
        </CardHeader>
        <CardContent>
          {(!profile?.guardians || profile.guardians.length === 0) ? (
            <div className="py-6 text-center text-xs text-taupe">No guardian contacts recorded.</div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {profile.guardians.map(g => (
                <div
                  key={g.id}
                  className="p-4 bg-surface-ground rounded-xl border border-sandstone space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-espresso text-sm">{g.full_name}</span>
                    <Badge variant={g.is_primary ? 'walnut' : 'neutral'} size="sm">
                      {g.relationship_type || 'Guardian'} {g.is_primary ? '(Primary)' : ''}
                    </Badge>
                  </div>
                  <div className="text-taupe text-[11px] space-y-1">
                    <div>Contact: <span className="font-mono text-espresso font-semibold">{g.phone || '—'}</span></div>
                    <div>Email: <span className="text-espresso">{g.email || '—'}</span></div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

