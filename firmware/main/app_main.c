#include "homeai.h"
#include "fixtures.h"
#include <stdio.h>
void app_main(void){const char* candidates[]={fixtures[0].a,fixtures[0].b};char out[128];if(home_generate(fixtures[0].frame,candidates,2,out,sizeof(out)))printf("HOMEAI SIM ONLY: %s\n",out);else puts("HOMEAI FAIL CLOSED");}
