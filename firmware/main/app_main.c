#include "homeai.h"
#include <stdio.h>
void app_main(void){const char* candidates[]={"toiy","chugj ta"};char out[32];if(home_generate("washer status running yes zz ",candidates,2,out,sizeof(out)))printf("HOMEAI SIM ONLY: %s\n",out);else puts("HOMEAI FAIL CLOSED");}
